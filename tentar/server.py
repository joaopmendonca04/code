"""Servidor local da Plataforma de Participação Cidadã.

Uso: python server.py
Abre: http://127.0.0.1:8000
"""
from __future__ import annotations

import hmac
import json
import os
import re
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from backend.scraper import load_cache, refresh_agenda
from backend.complaints import (
    ComplaintError,
    create_complaint,
    get_public_complaint,
    init_db as init_complaints_db,
    list_admin_complaints,
    list_public_complaints,
    moderate_complaint,
    public_stats,
    track_complaint,
)

ROOT = Path(__file__).resolve().parent
HOST = os.getenv("HOST", "127.0.0.1")
PORT = int(os.getenv("PORT", "8000"))
MAX_BODY_BYTES = 64 * 1024


class PlatformHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "strict-origin-when-cross-origin")
        super().end_headers()

    def _send_json(self, payload, status=200):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _read_json(self):
        raw_length = self.headers.get("Content-Length", "0")
        try:
            length = int(raw_length)
        except ValueError as exc:
            raise ComplaintError("Comprimento do pedido inválido.") from exc
        if length < 0 or length > MAX_BODY_BYTES:
            raise ComplaintError("O pedido é demasiado grande.")
        raw = self.rfile.read(length) if length else b"{}"
        try:
            payload = json.loads(raw.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError) as exc:
            raise ComplaintError("O conteúdo enviado não é JSON válido.") from exc
        if not isinstance(payload, dict):
            raise ComplaintError("O formato do pedido é inválido.")
        return payload

    def _admin_authorized(self):
        expected = os.getenv("COMPLAINTS_ADMIN_TOKEN", "")
        supplied = self.headers.get("X-Complaints-Admin-Token", "")
        return bool(expected) and hmac.compare_digest(supplied, expected)

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path
        query = {key: values[-1] for key, values in parse_qs(parsed.query).items()}

        if path == "/api/agenda":
            return self._send_json(load_cache())
        if path == "/api/health":
            agenda = load_cache()
            return self._send_json({
                "ok": True,
                "agenda_status": agenda.get("meta", {}).get("status"),
                "last_success": agenda.get("meta", {}).get("last_success"),
                "complaints_api": True,
            })

        if path == "/api/complaints":
            return self._send_json({"items": list_public_complaints(query)})
        if path == "/api/complaints/stats":
            return self._send_json(public_stats())
        if path.startswith("/api/complaints/"):
            reference = path.rsplit("/", 1)[-1]
            item = get_public_complaint(reference)
            if not item:
                return self._send_json({"error": "Sinalização pública não encontrada."}, 404)
            return self._send_json(item)
        if path == "/api/admin/complaints":
            if not self._admin_authorized():
                return self._send_json({"error": "Acesso reservado. Confirma o token de administração no servidor."}, 401)
            state = query.get("state", "pending")
            return self._send_json({"items": list_admin_complaints(state)})

        # Não expor código Python, bases de dados nem caches internas.
        if path.startswith("/backend/") or path.endswith((".py", ".sqlite", ".db")):
            self.send_error(404)
            return
        return super().do_GET()

    def do_POST(self):
        path = urlparse(self.path).path
        try:
            if path == "/api/complaints":
                result = create_complaint(self._read_json())
                return self._send_json(result, 201)

            if path == "/api/complaints/track":
                payload = self._read_json()
                result = track_complaint(payload.get("reference", ""), payload.get("access_code", ""))
                if not result:
                    return self._send_json({"error": "Referência ou código de acesso inválido."}, 404)
                return self._send_json(result)

            match = re.fullmatch(r"/api/admin/complaints/([A-Z0-9-]+)/moderate", path)
            if match:
                if not self._admin_authorized():
                    return self._send_json({"error": "Acesso reservado. Confirma o token de administração no servidor."}, 401)
                reference = match.group(1)
                if not moderate_complaint(reference, self._read_json()):
                    return self._send_json({"error": "Sinalização não encontrada."}, 404)
                return self._send_json({"ok": True, "message": "Decisão de moderação guardada."})

            if path == "/api/agenda/refresh":
                expected = os.getenv("AGENDA_ADMIN_TOKEN", "")
                supplied = self.headers.get("X-Admin-Token", "")
                local_client = self.client_address[0] in ("127.0.0.1", "::1")
                if expected:
                    if not hmac.compare_digest(supplied, expected):
                        return self._send_json({"error": "Não autorizado."}, 401)
                elif not local_client:
                    return self._send_json({"error": "Define AGENDA_ADMIN_TOKEN para permitir atualizações remotas."}, 403)
                payload = refresh_agenda()
                return self._send_json(payload)

            self.send_error(404)
        except ComplaintError as exc:
            return self._send_json({"error": str(exc)}, 400)
        except Exception as exc:  # noqa: BLE001 - erro técnico enviado sem traceback ao cliente
            print(f"Erro na API {path}: {exc}")
            return self._send_json({"error": "Ocorreu um erro interno. Tenta novamente mais tarde."}, 500)


def main():
    init_complaints_db()
    print(f"Plataforma Açores disponível em http://{HOST}:{PORT}")
    print("API da agenda: /api/agenda | Estado: /api/health")
    print("API E-complaints: /api/complaints | Administração: /api/admin/complaints")
    if not os.getenv("COMPLAINTS_ADMIN_TOKEN"):
        print("AVISO: define COMPLAINTS_ADMIN_TOKEN para ativar o painel de moderação.")
    ThreadingHTTPServer((HOST, PORT), PlatformHandler).serve_forever()


if __name__ == "__main__":
    main()
