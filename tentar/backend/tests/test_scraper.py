import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

from bs4 import BeautifulSoup
from backend.scraper import extract_events, extract_documents, parse_date

SOURCE = {
    "key": "fixture", "name": "Fonte de teste",
    "url": "https://example.test/agenda", "kind": "events_and_docs"
}


def test_parse_numeric_date_and_time_event():
    html = '''<ul><li><a href="/evento/plenario">Período Legislativo de Janeiro 15-01-2027 - 10:00</a></li></ul>'''
    events = extract_events(BeautifulSoup(html, "html.parser"), SOURCE)
    assert any(e["date"] == "2027-01-15" and e["time"] == "10:00" for e in events)
    assert any("Janeiro" in e["title"] for e in events)


def test_parse_long_date_format_from_week_agenda():
    html = '''<article><h3>Comissão de Economia</h3><p>Data: 29 de setembro de 2026</p><p>Hora: 10:30</p><a href="/convocatoria.pdf">Convocatória</a></article>'''
    events = extract_events(BeautifulSoup(html, "html.parser"), SOURCE)
    assert any(e["date"] == "2026-09-29" and "Comissão de Economia" in e["title"] for e in events)


def test_extract_pdf_document():
    html = '''<a href="/files/convocatoria.pdf">Convocatória - Comissão de Economia</a>'''
    docs = extract_documents(BeautifulSoup(html, "html.parser"), SOURCE)
    assert docs and docs[0]["url"] == "https://example.test/files/convocatoria.pdf"


def test_parse_invalid_date():
    date, _ = parse_date("31-02-2027")
    assert date is None


def test_parse_numbered_agenda_item_with_status():
    html = '''<ul><li>1 - Projeto de Resolução n.º 86/XIII - Recomenda ao Governo Regional - Aprovado - 16/12/2026</li></ul>'''
    events = extract_events(BeautifulSoup(html, "html.parser"), SOURCE)
    assert any(e["date"] == "2026-12-16" and e["status"] == "Aprovado" for e in events)
