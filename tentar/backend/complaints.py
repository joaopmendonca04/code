"""Armazenamento e API de sinalizações cidadãs (E-complaints).

As sinalizações são privadas por defeito e só aparecem publicamente após
moderação explícita e consentimento para publicação anonimizada.
Este módulo não substitui canais formais de reclamação das entidades públicas.
"""
from __future__ import annotations

import hashlib
import hmac
import re
import secrets
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
BACKEND_DIR = Path(__file__).resolve().parent
DB_FILE = BACKEND_DIR / "complaints.sqlite"

CATEGORIES = {
    "transportes": "Transportes e mobilidade",
    "saude": "Saúde",
    "educacao": "Educação",
    "ambiente": "Ambiente e resíduos",
    "habitacao": "Habitação",
    "servicos-publicos": "Serviços públicos",
    "acessibilidade": "Acessibilidade",
    "outro": "Outro assunto",
}
ISLANDS = [
    "Regional", "Santa Maria", "São Miguel", "Terceira", "Graciosa",
    "São Jorge", "Pico", "Faial", "Flores", "Corvo",
]
STATUSES = {
    "received": "Recebida",
    "under_review": "Em análise pela equipa",
    "referred": "Encaminhada para entidade competente",
    "response_received": "Resposta registada",
    "closed": "Encerrada",
    "not_accepted": "Não aceite para publicação",
}
MODERATION_STATES = {"pending", "approved", "rejected"}


class ComplaintError(ValueError):
    pass


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def connect() -> sqlite3.Connection:
    DB_FILE.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_FILE, timeout=15)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


@contextmanager
def db_connection():
    conn = connect()
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> None:
    with db_connection() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS complaints (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                reference TEXT NOT NULL UNIQUE,
                title TEXT NOT NULL,
                description TEXT NOT NULL,
                category TEXT NOT NULL,
                island TEXT NOT NULL,
                municipality TEXT NOT NULL DEFAULT '',
                target_entity TEXT NOT NULL DEFAULT '',
                allow_public INTEGER NOT NULL DEFAULT 0,
                is_published INTEGER NOT NULL DEFAULT 0,
                moderation_state TEXT NOT NULL DEFAULT 'pending',
                status TEXT NOT NULL DEFAULT 'received',
                public_update TEXT NOT NULL DEFAULT '',
                public_description TEXT NOT NULL DEFAULT '',
                internal_note TEXT NOT NULL DEFAULT '',
                access_salt TEXT NOT NULL,
                access_hash TEXT NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
        """)
        columns = {row[1] for row in conn.execute("PRAGMA table_info(complaints)").fetchall()}
        if "public_description" not in columns:
            conn.execute("ALTER TABLE complaints ADD COLUMN public_description TEXT NOT NULL DEFAULT ''")
        conn.execute("CREATE INDEX IF NOT EXISTS idx_complaints_public ON complaints(is_published, moderation_state, created_at)")
        conn.execute("CREATE INDEX IF NOT EXISTS idx_complaints_filters ON complaints(category, island, status)")


def _text(value: Any, field: str, minimum: int, maximum: int, required: bool = True) -> str:
    if value is None:
        value = ""
    if not isinstance(value, str):
        raise ComplaintError(f"O campo '{field}' tem um formato inválido.")
    value = value.strip()
    if required and len(value) < minimum:
        raise ComplaintError(f"O campo '{field}' deve ter pelo menos {minimum} caracteres.")
    if len(value) > maximum:
        raise ComplaintError(f"O campo '{field}' não pode ultrapassar {maximum} caracteres.")
    return value


def _new_access_code() -> str:
    alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    return "-".join("".join(secrets.choice(alphabet) for _ in range(4)) for _ in range(3))


def _hash_access_code(reference: str, code: str, salt_hex: str) -> str:
    salt = bytes.fromhex(salt_hex)
    material = f"{reference}:{code.strip().upper()}".encode("utf-8")
    return hashlib.pbkdf2_hmac("sha256", material, salt, 180_000).hex()


def create_complaint(payload: dict[str, Any]) -> dict[str, Any]:
    title = _text(payload.get("title"), "título", 10, 140)
    description = _text(payload.get("description"), "descrição", 40, 5000)
    category = _text(payload.get("category"), "categoria", 1, 40)
    island = _text(payload.get("island"), "ilha", 1, 40)
    municipality = _text(payload.get("municipality"), "concelho", 0, 100, required=False)
    target_entity = _text(payload.get("target_entity"), "entidade", 0, 140, required=False)

    if category not in CATEGORIES:
        raise ComplaintError("Seleciona uma categoria válida.")
    if island not in ISLANDS:
        raise ComplaintError("Seleciona uma ilha ou o âmbito regional.")
    if not isinstance(payload.get("allow_public", False), bool):
        raise ComplaintError("A opção de publicação tem um formato inválido.")
    if payload.get("acknowledged") is not True:
        raise ComplaintError("Confirma que compreendes a finalidade e os limites deste serviço.")

    created = utc_now()
    reference = f"PAC-{datetime.now(timezone.utc).year}-{secrets.token_hex(4).upper()}"
    access_code = _new_access_code()
    salt_hex = secrets.token_bytes(16).hex()
    access_hash = _hash_access_code(reference, access_code, salt_hex)

    with db_connection() as conn:
        conn.execute("""
            INSERT INTO complaints (
                reference, title, description, category, island, municipality,
                target_entity, allow_public, is_published, moderation_state,
                status, access_salt, access_hash, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 'pending', 'received', ?, ?, ?, ?)
        """, (
            reference, title, description, category, island, municipality,
            target_entity, int(payload.get("allow_public", False)), salt_hex,
            access_hash, created, created,
        ))

    return {
        "reference": reference,
        "access_code": access_code,
        "status": "received",
        "status_label": STATUSES["received"],
        "created_at": created,
        "message": "Sinalização recebida. Será analisada pela equipa antes de qualquer publicação.",
        "public_note": "Guarda o código de acesso: será necessário para acompanhares o estado desta sinalização.",
    }


def _public_record(row: sqlite3.Row, public: bool = False) -> dict[str, Any]:
    description = row["public_description"] if public and row["public_description"] else row["description"]
    return {
        "reference": row["reference"],
        "title": row["title"],
        "description": description,
        "category": row["category"],
        "category_label": CATEGORIES.get(row["category"], row["category"]),
        "island": row["island"],
        "municipality": row["municipality"],
        "target_entity": row["target_entity"],
        "status": row["status"],
        "status_label": STATUSES.get(row["status"], row["status"]),
        "public_update": row["public_update"],
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
    }


def list_public_complaints(query: dict[str, str] | None = None) -> list[dict[str, Any]]:
    query = query or {}
    sql = "SELECT * FROM complaints WHERE is_published=1 AND moderation_state='approved' AND status!='not_accepted'"
    params: list[Any] = []
    category = query.get("category", "")
    island = query.get("island", "")
    status = query.get("status", "")
    search = query.get("q", "").strip()[:100]
    if category in CATEGORIES:
        sql += " AND category=?"; params.append(category)
    if island in ISLANDS:
        sql += " AND island=?"; params.append(island)
    if status in STATUSES and status != "not_accepted":
        sql += " AND status=?"; params.append(status)
    if search:
        sql += " AND (title LIKE ? OR description LIKE ?)"
        params.extend([f"%{search}%", f"%{search}%"])
    sql += " ORDER BY updated_at DESC LIMIT 100"
    with db_connection() as conn:
        rows = conn.execute(sql, params).fetchall()
    return [_public_record(row, public=True) for row in rows]


def public_stats() -> dict[str, Any]:
    with db_connection() as conn:
        total = conn.execute("SELECT COUNT(*) FROM complaints WHERE is_published=1 AND moderation_state='approved'").fetchone()[0]
        by_island = conn.execute("SELECT island, COUNT(*) AS n FROM complaints WHERE is_published=1 AND moderation_state='approved' GROUP BY island").fetchall()
        by_category = conn.execute("SELECT category, COUNT(*) AS n FROM complaints WHERE is_published=1 AND moderation_state='approved' GROUP BY category").fetchall()
    return {
        "total": total,
        "by_island": {row["island"]: row["n"] for row in by_island},
        "by_category": {row["category"]: row["n"] for row in by_category},
    }


def get_public_complaint(reference: str) -> dict[str, Any] | None:
    with db_connection() as conn:
        row = conn.execute("SELECT * FROM complaints WHERE reference=? AND is_published=1 AND moderation_state='approved'", (reference,)).fetchone()
    return _public_record(row, public=True) if row else None


def track_complaint(reference: str, access_code: str) -> dict[str, Any] | None:
    reference = (reference or "").strip().upper()
    access_code = (access_code or "").strip().upper()
    if not re.fullmatch(r"PAC-20\d{2}-[A-F0-9]{8}", reference) or len(access_code) < 10 or len(access_code) > 20:
        return None
    with db_connection() as conn:
        row = conn.execute("SELECT * FROM complaints WHERE reference=?", (reference,)).fetchone()
    if not row:
        return None
    candidate = _hash_access_code(reference, access_code, row["access_salt"])
    if not hmac.compare_digest(candidate, row["access_hash"]):
        return None
    result = _public_record(row)
    result.update({
        "moderation_state": row["moderation_state"],
        "moderation_label": {"pending": "A aguardar moderação", "approved": "Validada pela equipa", "rejected": "Não aceite"}.get(row["moderation_state"], row["moderation_state"]),
        "is_published": bool(row["is_published"]),
        "allow_public": bool(row["allow_public"]),
        "internal_note": "",  # notas internas nunca são devolvidas ao cidadão
    })
    return result


def list_admin_complaints(moderation_state: str = "pending") -> list[dict[str, Any]]:
    with db_connection() as conn:
        if moderation_state in MODERATION_STATES:
            rows = conn.execute("SELECT * FROM complaints WHERE moderation_state=? ORDER BY created_at ASC LIMIT 200", (moderation_state,)).fetchall()
        else:
            rows = conn.execute("SELECT * FROM complaints ORDER BY created_at DESC LIMIT 200").fetchall()
    items = []
    for row in rows:
        item = _public_record(row)
        item.update({
            "moderation_state": row["moderation_state"],
            "allow_public": bool(row["allow_public"]),
            "is_published": bool(row["is_published"]),
            "public_description": row["public_description"],
            "internal_note": row["internal_note"],
        })
        items.append(item)
    return items


def moderate_complaint(reference: str, payload: dict[str, Any]) -> bool:
    moderation_state = payload.get("moderation_state")
    status = payload.get("status", "under_review")
    publish = payload.get("publish", False)
    public_update = _text(payload.get("public_update", ""), "atualização pública", 0, 1000, required=False)
    public_description = _text(payload.get("public_description", ""), "texto público anonimizado", 0, 5000, required=False)
    internal_note = _text(payload.get("internal_note", ""), "nota interna", 0, 2000, required=False)
    if moderation_state not in MODERATION_STATES:
        raise ComplaintError("Estado de moderação inválido.")
    if status not in STATUSES:
        raise ComplaintError("Estado da sinalização inválido.")
    if not isinstance(publish, bool):
        raise ComplaintError("A opção de publicação é inválida.")
    if moderation_state == "rejected":
        publish = False
        status = "not_accepted"
    with db_connection() as conn:
        row = conn.execute("SELECT allow_public FROM complaints WHERE reference=?", (reference,)).fetchone()
        if not row:
            return False
        if publish and not row["allow_public"]:
            raise ComplaintError("O cidadão não autorizou a publicação anonimizada desta sinalização.")
        if publish and len(public_description) < 40:
            raise ComplaintError("Antes de publicar, escreve uma versão pública anonimizada com pelo menos 40 caracteres.")
        conn.execute("""
            UPDATE complaints SET moderation_state=?, is_published=?, status=?,
                public_update=?, public_description=?, internal_note=?, updated_at=? WHERE reference=?
        """, (moderation_state, int(publish), status, public_update, public_description, internal_note, utc_now(), reference))
    return True
