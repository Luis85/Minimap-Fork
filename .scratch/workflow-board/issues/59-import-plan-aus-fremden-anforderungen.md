# 59: Import-Plan aus fremden Anforderungen

**What to build:** Eine reine Funktion liest Markdown-Dateien mit Frontmatter und eine Zuordnung (Typ → Epic, Feature, Ticket oder nichts; Status → Triage-Status) und rechnet daraus den Import-Plan mit Epics, Features, Tickets und Zählern, ohne zu schreiben ([Spec](../specs/anforderungen-importieren.md), Entscheidungen 2 bis 7 und 10).

**Type:** task

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Die Funktion liefert je gefundenem Typ und je gefundenem Ticket-Status die Anzahl, mit der Vorbelegung aus Entscheidung 3 und 4.
  - Prüfung: standard · Zähler und Vorbelegung stimmen für die Fixture · manual
- [ ] Der Elternteil wird über `[[Name]]`, `[[Name|Text]]` und einfachen Text aufgelöst, unabhängig vom Ordner der Datei.
  - Prüfung: standard · Unit-Test je Form · manual
- [ ] Ein Ticket unter einem Ticket landet im Feature des obersten Ticket-Vorfahren mit Verweis „Teil von #NN“; ein Feature unter Feature oder Ticket im nächsten Epic darüber.
  - Prüfung: standard · Unit-Test mit vierter Stufe · manual
- [ ] Tickets ohne Feature kommen ins Feature „Ohne Feature“; nicht gefundene Elternteile und doppelte Namen stehen als eigene Zähler mit Dateiliste im Plan, nichts fällt still weg.
  - Prüfung: standard · Summe aller Zähler gleich Zahl der Dateien · manual
- [ ] Tickets sind je Feature nach `order` nummeriert, sonst nach Titel; Ordnernamen und Epic-IDs kollidieren nicht mit vorhandenen, gleiche Epics werden wiederverwendet; schon importierte Quelldateien (`imported_from`) werden übersprungen.
  - Prüfung: standard · Unit-Test mit vorhandenem Basisordner · manual
- [ ] Ungültige Frontmatter wird mit Valibot gelesen und fällt auf Vorgaben zurück; der Plan ist ein Ergebnis mit `reason` aus einer geschlossenen Menge, nie eine Ausnahme.
  - Prüfung: standard · Property-Test mit zufälliger Frontmatter · manual
- [ ] Eine erfundene Fixture unter `fixtures/workflow-board/import/` hat die Form echter Quellen (mehrere Typen je Stufe, Typen ohne Ziel, Dateien ohne Typ, vierte Stufe, verwaiste und doppelte Namen, leerer Status) und enthält keine Kundendaten.
  - Prüfung: review · Inhalt der Fixture gelesen · manual
- [ ] Der Plan für 700 Dateien steht unter einer Sekunde.
  - Prüfung: standard · Test mit erzeugten Dateien · manual

## Comments

- 18.12.2026: gebaut in Welle 1 (1ae62a160, 8d8b65785, e8d7b8179), Prüfung am Ende. `counts` zählt Dateien je Ausgang, nicht geplante Objekte.
