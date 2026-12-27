---
stage: refine
---

# 38: Ein Agent erstellt den Soll/Ist-Bericht für seinen Pull Request

**What to build:** Ein Agent bekommt einen Pull Request und erstellt dafür mit den Werkzeugen von Minimap einen Soll/Ist-Bericht: Bausteine in Schichten, je Baustein Soll, Ist und so weit gefüllt, wie seine Tickets gebaut sind. Derselbe Stand ergibt immer denselben Bericht.

**Type:** task

**Blocked by:** –

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Entscheidungen 351 bis 354

Das Bild gibt es heute nur im Leitstand der Factory: `scripts/leitstand/schaubild.ts`, `zaehlen.ts` und `schaubild-seite.ts` auf dem Branch `factory/zielarchitektur/art-director`, für ein ganzes Vorhaben und mit der Laufdatei `lauf.json`. Regeln und Bild lassen sich übernehmen, die Laufdatei nicht. Pull Requests liest ein Agent schon über `pull-requests.list` und `pull-requests.inspect` (`src/shared/plugins/pull-requests/operations.ts`).

## Wer liefert was

| Teil | Woher | Folgt derselbe Stand immer daraus? |
| --- | --- | --- |
| Bausteine, Schichten, Sätze zu Soll und Ist, Zuordnung der Tickets | Beschreibung, die der Agent schreibt; sie liegt als Datei neben der Akte und wird mit eingecheckt | ja, sie gehört zum Commit |
| Zahlen, Füllung, Stand je Ticket | rechnet Minimap aus den Tickets am Commit | ja |
| Titel, Branch, Datum | Akte und Commit | ja, nie die Uhr |
| Prüfungen und Stand auf GitHub | stehen nicht im Bericht | – |

## Abnahmekriterien

- [ ] Eine lesende Operation im Katalog nimmt die Kennung eines Pull Requests und liefert den Bericht als Daten und als eigenständige Seite. CLI, MCP und Fenster rufen dieselbe Operation; sie verlangt „Sehen“.
  - Prüfung: standard · Test je Gesicht gegen dasselbe Beispielprojekt · manual
- [ ] Gleicher Commit und gleiche Beschreibung ergeben Byte für Byte denselben Bericht, auch auf einem anderen Rechner, in anderer Zeitzone und zu anderer Zeit, ohne Netz und ohne Modell. Der Bericht nennt den Commit.
  - Prüfung: critical · Test mit zwei Läufen, anderer Uhr und Zeitzone; in der CI unter Linux und Windows verglichen · manual
- [ ] Zahlen und Füllung kommen nur aus den Tickets am Commit: Gebaut ist, was dort in der Prüfspalte steht oder geschlossen ist (E352). Eine Zahl oder ein „gebaut“ in der Beschreibung lehnt Minimap mit einem geschlossenen Grund ab.
  - Prüfung: critical · Test mit gefälschten Zahlen in der Beschreibung · manual
- [ ] Der Bericht gilt nur für diesen Pull Request: Er zählt die Tickets, die seine Beschreibung nennt. Ohne Beschreibung zählt er die Tickets, die der Branch gegenüber der Basis ändert, je Bereich ein Baustein, und sagt, dass Soll und Ist noch fehlen.
  - Prüfung: standard · Test mit und ohne Beschreibung · manual
- [ ] Jedes Ticket zählt genau einmal. Fehlende, doppelte und unbekannte Tickets nennt der Bericht mit Namen; nichts fällt still weg.
  - Prüfung: critical · Test je Fall · manual
- [ ] Der Stand jedes Bausteins steht auch als Wort da, nicht nur als Farbe; hell und dunkel, breit und schmal lesbar, Deutsch und Englisch.
  - Prüfung: review · Sichtprüfung und Prüfung auf Barrierefreiheit · manual
- [ ] Der Bericht enthält nichts, was der Aufrufer nicht lesen darf. Text aus Tickets und Beschreibung erscheint nur als Text, nie als HTML oder Script.
  - Prüfung: critical · Test mit HTML in Titel und Sätzen, Test mit gesperrter Datei · manual
- [ ] Erstellen ändert nichts: keine Datei, keine Akte, nichts auf GitHub. Veröffentlichen bleibt ein eigener Schritt.
  - Prüfung: critical · Test: Projektordner vorher und nachher gleich · manual

## Entschieden

1. „Gebaut“ heißt: Das Ticket steht am Commit des Pull Requests in der Prüfspalte oder ist geschlossen. Merges allein zählen nicht (E352).
2. Die Beschreibung schreibt der Agent als gewöhnliche Datei in seinem Worktree; Minimap prüft sie nur (E353).
3. Gebaut wird nach dem Umbau, wie agent-driven-interactions/85 und sessions/97 (E354).

## Comments

- 27.12.2026 · Vom Nutzer gewünscht (im Chat der Leitung): Ein Agent bekommt einen Pull Request und kann für ihn einen deterministischen Soll/Ist-Bericht mit den Werkzeugen von Minimap erstellen.
- 27.12.2026 · Der Nutzer hat die drei Vorschläge angenommen (E352 bis E354). Nicht vor dem Ende des Umbaus beginnen.
