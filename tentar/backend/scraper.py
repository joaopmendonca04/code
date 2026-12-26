"""Recolha conservadora de informação pública da agenda da ALRAA.

O scraper evita adivinhar estados ou resultados: só guarda o texto e as datas
que consegue identificar claramente no conteúdo publicado pela fonte.
"""
from __future__ import annotations

import json
import os
import re
import tempfile
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urljoin, urlparse

import requests
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
BACKEND_DIR = Path(__file__).resolve().parent
CACHE_FILE = BACKEND_DIR / "agenda_cache.json"
USER_AGENT = "ParticipacaoCidadaAcoresAgenda/1.0 (recolha de informação pública; contacto: administrador do site)"
TIMEOUT_SECONDS = 22

SOURCES = [
    {
        "key": "calendar",
        "name": "Calendário da ALRAA",
        "url": "https://www.alra.pt/index.php/9-homepage-tabs/25-calendario",
        "kind": "events",
    },
    {
        "key": "weekly",
        "name": "Agenda da Semana da ALRAA",
        "url": "https://www.alra.pt/index.php/destaques/1797-agenda-da-semana",
        "kind": "events_and_docs",
    },
    {
        "key": "parliamentary",
        "name": "Agenda Parlamentar da ALRAA",
        "url": "https://www.alra.pt/index.php/destaques/248-agenda-parlamentar",
        "kind": "documents",
    },
]

# Portal complementar mostrado na captura de ecrã do projeto. Só é consultado
# quando o proprietário o ativa explicitamente após confirmar que o acesso é público.
DETAILED_AGENDA_URL = os.getenv("ALRA_DETAILED_AGENDA_URL", "").strip()
if DETAILED_AGENDA_URL:
    parsed_detailed = urlparse(DETAILED_AGENDA_URL)
    if parsed_detailed.scheme == "https" and parsed_detailed.hostname and (parsed_detailed.hostname == "alra.pt" or parsed_detailed.hostname.endswith(".alra.pt")):
        SOURCES.append({
            "key": "detailed_agenda",
            "name": "Agenda detalhada da ALRAA",
            "url": DETAILED_AGENDA_URL,
            "kind": "events_and_docs",
        })

MONTHS = {
    "janeiro": 1, "fevereiro": 2, "março": 3, "marco": 3,
    "abril": 4, "maio": 5, "junho": 6, "julho": 7,
    "agosto": 8, "setembro": 9, "outubro": 10,
    "novembro": 11, "dezembro": 12,
}
DATE_PATTERNS = [
    re.compile(r"(?P<day>\d{1,2})[./-](?P<month>\d{1,2})[./-](?P<year>20\d{2})"),
    re.compile(r"(?P<day>\d{1,2})\s+de\s+(?P<month_name>[A-Za-zÀ-ÿ]+)\s+de\s+(?P<year>20\d{2})", re.I),
]
TIME_RE = re.compile(r"(?<!\d)([01]?\d|2[0-3]):[0-5]\d(?!\d)")


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def clean_text(value: str) -> str:
    return re.sub(r"\s+", " ", value or "").strip(" \t\r\n·|-–—")


def parse_date(text: str):
    for pattern in DATE_PATTERNS:
        match = pattern.search(text or "")
        if not match:
            continue
        groups = match.groupdict()
        day = int(groups["day"])
        year = int(groups["year"])
        month = int(groups["month"]) if groups.get("month") else MONTHS.get(groups.get("month_name", "").casefold())
        if not month:
            continue
        try:
            return datetime(year, month, day).date().isoformat(), match.span()
        except ValueError:
            return None, None
    return None, None


def is_http_url(url: str) -> bool:
    return urlparse(url).scheme in ("http", "https")


def infer_type(title: str) -> str:
    text = (title or "").casefold()
    if any(word in text for word in ("plenário", "período legislativo", "sessão plenária")):
        return "Plenário"
    if any(word in text for word in ("comissão", "audição", "grupo de trabalho")):
        return "Comissão"
    if any(word in text for word in ("presidente", "presidência", "vice-presidente")):
        return "Presidência"
    return "Outro"


def infer_status(text: str):
    lower = (text or "").casefold()
    for phrase in ("debate concluído", "aprovado", "rejeitado", "apresentada", "retirada", "em apreciação", "em discussão"):
        if phrase in lower:
            return phrase.title()
    return None


def title_from_block(block_text: str, anchor_text: str = "") -> str:
    anchor = clean_text(anchor_text)
    if anchor and anchor.casefold() not in {"convocatória", "ver mais", "ler mais", "mais informação", "pdf"}:
        return anchor
    lines = [clean_text(line) for line in (block_text or "").splitlines()]
    lines = [line for line in lines if line and not re.match(r"^(data\s*:|hora\s*:|convocat[oó]ria$|\d{1,2}:\d{2}$)", line, re.I)]
    for line in lines:
        if parse_date(line)[0] or TIME_RE.search(line):
            continue
        if len(line) > 5:
            return line[:300]
    # Fallback para o texto corrido quando o HTML não tem quebras de linha.
    parsed, span = parse_date(block_text)
    if span:
        candidate = clean_text(block_text[:span[0]])
        if candidate:
            return candidate[:300]
    return "Atividade parlamentar publicada pela ALRAA"


def event_from_block(block_text: str, source: dict, detail_url: str = "", anchor_text: str = ""):
    text = clean_text(block_text)
    date, _ = parse_date(text)
    if not date:
        return None

    # Formato usado em agendas por pontos: "1 - Título - Aprovado - 15/12/2026".
    detailed_match = re.search(
        r"^\s*\d+\s*[-–.]\s*(?P<title>.+?)\s*[-–]\s*(?P<status>aprovado|aprovada|rejeitado|rejeitada|debate concluído|retirado|retirada|em discussão|em apreciação)\s*[-–]\s*(?P<date>\d{1,2}[./-]\d{1,2}[./-]20\d{2})\s*$",
        text, re.I,
    )
    if detailed_match:
        title = clean_text(detailed_match.group("title"))
        status = detailed_match.group("status").title()
    else:
        title = title_from_block(block_text, anchor_text)
        status = infer_status(text)

    time_match = TIME_RE.search(text)
    time = time_match.group(0) if time_match else ""
    description = text
    if description.casefold().startswith(title.casefold()):
        description = description[len(title):].strip(" -–—:;,.|")
    return {
        "id": "|".join([date, time, re.sub(r"\W+", "-", title.casefold()).strip("-")[:90]]),
        "title": title,
        "date": date,
        "time": time,
        "type": infer_type(title),
        "status": status,
        "description": description[:600],
        "detail_url": detail_url or source["url"],
        "source_url": source["url"],
        "source_name": source["name"],
    }


def extract_events(soup: BeautifulSoup, source: dict):
    found = {}

    # Primeiro, tenta unidades semânticas comuns nos módulos de eventos/Joomla.
    selectors = "li, article, tr, .event, .event-item, .mod_events_latest, .jev_row, .item, .item-page"
    for node in soup.select(selectors):
        raw = node.get_text("\n", strip=True)
        text = clean_text(raw)
        if len(text) < 14 or len(text) > 1100 or not parse_date(text)[0]:
            continue
        anchor = node.find("a", href=True)
        href = urljoin(source["url"], anchor["href"]) if anchor else source["url"]
        if not is_http_url(href):
            href = source["url"]
        event = event_from_block(raw, source, href, anchor.get_text(" ", strip=True) if anchor else "")
        if event:
            found[event["id"]] = event

    # Depois, percorre linhas de texto para módulos que não usam cartões semânticos.
    lines = [clean_text(line) for line in soup.get_text("\n").splitlines()]
    lines = [line for line in lines if line]
    for index, line in enumerate(lines):
        date, _ = parse_date(line)
        if date:
            # Os eventos do calendário costumam trazer título, data e hora na mesma linha.
            if len(line) > 12:
                event = event_from_block(line, source)
            else:
                # A Agenda da Semana pode apresentar título numa linha e data na seguinte.
                context = lines[max(0, index - 2): min(len(lines), index + 3)]
                event = event_from_block("\n".join(context), source)
            if event:
                found[event["id"]] = event
            continue
        # Padrão de agenda semanal: uma linha "Data: 29 de setembro de 2026".
        if line.casefold().startswith("data") and parse_date(line)[0]:
            context = lines[max(0, index - 2): min(len(lines), index + 3)]
            event = event_from_block("\n".join(context), source)
            if event:
                found[event["id"]] = event

    # Captura também ligações individuais cujo bloco mais próximo contém uma data.
    for anchor in soup.select("a[href]"):
        anchor_text = clean_text(anchor.get_text(" ", strip=True))
        if not anchor_text:
            continue
        parent = anchor
        for _ in range(4):
            if parent.parent is None:
                break
            parent = parent.parent
            raw = parent.get_text("\n", strip=True)
            if len(raw) > 1000:
                continue
            if parse_date(raw)[0]:
                candidate_url = urljoin(source["url"], anchor["href"])
                if not is_http_url(candidate_url):
                    candidate_url = source["url"]
                event = event_from_block(raw, source, candidate_url, anchor_text)
                if event:
                    found[event["id"]] = event
                break

    return list(found.values())


def extract_documents(soup: BeautifulSoup, source: dict):
    docs = {}
    for anchor in soup.select("a[href]"):
        href = urljoin(source["url"], anchor.get("href", ""))
        if not is_http_url(href):
            continue
        path = urlparse(href).path.casefold()
        text = clean_text(anchor.get_text(" ", strip=True))
        if not text:
            continue
        is_document = path.endswith((".pdf", ".doc", ".docx", ".odt", ".xls", ".xlsx")) or "download" in path
        if not is_document:
            continue
        docs[href] = {
            "title": text[:250],
            "url": href,
            "source_url": source["url"],
            "source_name": source["name"],
        }
    return list(docs.values())


def fetch_source(source: dict):
    response = requests.get(
        source["url"],
        headers={"User-Agent": USER_AGENT, "Accept": "text/html,application/xhtml+xml"},
        timeout=TIMEOUT_SECONDS,
    )
    response.raise_for_status()
    if "html" not in response.headers.get("Content-Type", "text/html").lower():
        raise ValueError("A fonte não devolveu uma página HTML.")
    soup = BeautifulSoup(response.content, "html.parser")
    events = extract_events(soup, source) if source["kind"] in ("events", "events_and_docs") else []
    documents = extract_documents(soup, source) if source["kind"] in ("documents", "events_and_docs") else []
    return events, documents


def load_cache():
    if not CACHE_FILE.exists():
        return {"meta": {"status": "not_loaded", "last_checked": None, "last_success": None, "sources": []}, "events": [], "documents": []}
    try:
        return json.loads(CACHE_FILE.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {"meta": {"status": "cache_error", "last_checked": None, "last_success": None, "sources": []}, "events": [], "documents": []}


def save_cache(payload: dict):
    CACHE_FILE.parent.mkdir(parents=True, exist_ok=True)
    fd, temp_path = tempfile.mkstemp(prefix="agenda-", suffix=".json", dir=str(CACHE_FILE.parent))
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as handle:
            json.dump(payload, handle, ensure_ascii=False, indent=2)
        os.replace(temp_path, CACHE_FILE)
    finally:
        if os.path.exists(temp_path):
            os.unlink(temp_path)


def refresh_agenda():
    old = load_cache()
    events_by_id = {}
    docs_by_url = {}
    statuses = []
    success_count = 0

    for source in SOURCES:
        try:
            events, docs = fetch_source(source)
            success_count += 1
            for event in events:
                events_by_id[event["id"]] = event
            for doc in docs:
                docs_by_url[doc["url"]] = doc
            statuses.append({"key": source["key"], "name": source["name"], "url": source["url"], "status": "ok", "events_found": len(events), "documents_found": len(docs), "checked_at": utc_now()})
        except Exception as exc:  # noqa: BLE001 - erro por fonte fica visível no estado da API
            statuses.append({"key": source["key"], "name": source["name"], "url": source["url"], "status": "error", "error": str(exc)[:300], "checked_at": utc_now()})

    # Não destruir uma cache válida se todas as fontes falharem ou mudarem de estrutura.
    parsed_anything = bool(events_by_id or docs_by_url)
    if parsed_anything:
        events = sorted(events_by_id.values(), key=lambda e: (e.get("date") or "9999", e.get("time") or ""))
        documents = sorted(docs_by_url.values(), key=lambda d: d.get("title", "").casefold())
        last_success = utc_now()
        status = "ok" if success_count == len(SOURCES) else "partial"
    else:
        events = old.get("events", [])
        documents = old.get("documents", [])
        last_success = (old.get("meta") or {}).get("last_success")
        status = "error" if success_count == 0 else "needs_review"

    payload = {
        "meta": {
            "status": status,
            "last_checked": utc_now(),
            "last_success": last_success,
            "source_count": len(SOURCES),
            "successful_sources": success_count,
            "sources": statuses,
            "message": "Os dados em cache foram preservados porque não foi possível extrair novos registos." if not parsed_anything else None,
        },
        "events": events,
        "documents": documents,
    }
    save_cache(payload)
    return payload


if __name__ == "__main__":
    result = refresh_agenda()
    print(json.dumps(result["meta"], ensure_ascii=False, indent=2))
    print(f"Eventos: {len(result['events'])} | Documentos: {len(result['documents'])}")
