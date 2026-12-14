# 01: Abschnitt „Zu prüfen“ im Feature Backlog

**What to build:** Das Feature Backlog zeigt ganz oben den Abschnitt „Zu prüfen“ mit allen Tickets des Ordners in einer Prüfspalte, die älteste zuerst; ein Klick öffnet die Ticket-Details.

**Type:** task

**Blocked by:** verified-delivery/02

**Status:** needs-triage

## Abnahmekriterien

- [ ] Die Auswahl ist eine reine Funktion in `src/shared/workflow/`: Tickets, deren Spalte (`columnOf`) eine Prüfspalte ist, über alle Features ohne `sunset`; archivierte und geschlossene fehlen.
- [ ] Je Zeile: Feature, Nummer und Titel, Wartezeit relativ (genaue Zeit im Tooltip), „n von m“ Kriterien und, sobald `verified-delivery/04` steht, der Stand der Belege als Wort.
- [ ] Sortiert nach Wartezeit, die älteste zuerst; die Wartezeit wird lokal gemerkt, ohne ein neues Feld im Ticket.
- [ ] Der Abschnitt ist einklappbar wie „Epics“ und „Weitere Features“; leer zeigt er „Nichts zu prüfen“. Ohne Prüfspalte in der Konfiguration fehlt er.
- [ ] Ein Klick öffnet die Ticket-Details des Tickets; Tastatur und Screenreader bedienbar; UI-Texte nur aus dem Katalog (de, en).
- [ ] Unit-Tests für die Auswahl und die Komponente; ein E2E-Fall mit zwei Features.

## Comments
