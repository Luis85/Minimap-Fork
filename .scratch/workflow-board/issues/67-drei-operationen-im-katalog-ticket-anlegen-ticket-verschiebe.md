# 67: Drei Operationen im Katalog: Ticket anlegen, Ticket verschieben, Board lesen

**What to build:** Die drei Operationen, mit denen das erste Inkrement die Hypothese des Plans prüft: das Board eines Ordners lesen, ein Ticket anlegen und ein Ticket verschieben, als Einträge des Katalogs mit den Handlern, die auch das Fenster nutzt.

**Type:** task

**Blocked by:** agenten-zugriff/24

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 4 · Entscheidungen 67, 76, 97

**Anforderungen:** A2, A3, A4

Die Kennungen der Operationen legt das Ticket fest. Heute antwortet das Board nur über das Ereignis `snapshot` nach `workflow.show`; eine Session startet es nur als Nebenwirkung (`ticketSession`, `startSession` bei `workflow.create-feature`), das gehört nicht hierher.

## Abnahmekriterien

- [ ] Eine Operation liefert das Board eines Ordners (Spalten, Features, Tickets mit Status und Blockern) als Ergebnis des Aufrufs, nicht als Ereignis `snapshot`; Stufe `see`.
  - Prüfung: standard · Test gegen ein Projekt unter `fixtures/` · manual
- [ ] Eine Operation legt ein Ticket im Format von `docs/agents/issue-tracker.md` an und antwortet mit Bereich und Nummer; Stufe `control`. Ist die Nummer vergeben, nimmt sie die nächste freie.
  - Prüfung: critical · Test: Die Datei gleicht Byte für Byte der, die das Board im Fenster für dieselbe Eingabe schreibt · manual
- [ ] Eine Operation setzt Status und Spalte eines Tickets wie das Ziehen im Fenster. Ein unbekanntes Ticket oder ein unzulässiger Wechsel antwortet mit einem geschlossenen Grund.
  - Prüfung: standard · Test je Grund · manual
- [ ] Für CLI und MCP entsteht kein Code neben den drei Katalogeinträgen (E97).
  - Prüfung: review · Der Diff ändert keine Datei der Gesichter (`cli-face.ts`, `mcp-face.ts`) und fügt dort keine hinzu · manual
- [ ] Die Operationen laufen ohne Fenster und nehmen den Ordner vom Aufrufer.
  - Prüfung: standard · Test im Zusammenbau ohne Fenster · manual
- [ ] Schreibt das Fenster zugleich an derselben Datei, geht keine der beiden Änderungen verloren: Die Operation schreibt über denselben Weg wie das Board.
  - Prüfung: critical · Test mit zwei gleichzeitigen Schreibvorgängen · manual

## Comments
