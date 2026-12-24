# 75: Sessions, Terminal und Shell: übrige Einträge des Fenstervertrags einordnen

**What to build:** Der Nutzer ordnet die Einträge der Bereiche Sessions (mit Harness-Details und Import) und Terminal und Shell ein, die der Session-Kern und der Harness nicht schon tragen.

**Type:** grilling

**Status:** ready-for-human

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 5 · Entscheidungen 75, 76, 92, 100

**Anforderungen:** A2

## Abnahmekriterien

- [ ] Eine Tabelle im Plan nennt je Eintrag: Operation des Katalogs mit Stufe, fensterprivat, entfällt oder „gehört nicht zum Session-Kern dieses Plans“ (`fork`, `archive`, `compact`, `revert`; E75). Zählung vom 24. Dezember 2026: Sessions 93 Anfragen, 88 fachlich, 5 fensterprivat, 5 unklar; Terminal und Shell 0 fachlich, 14 fensterprivat, 3 unklar.
  - Prüfung: review · Tabelle im Plan mit Entscheidungsnummer · manual
- [ ] Für `terminal.close`, `terminal.reconnect` und `shell.startAgent` steht eine Entscheidung.
  - Prüfung: review · Zeilen in der Tabelle · manual
- [ ] Für jede Fähigkeit, die eine Operation wird und kein Ticket hat, entsteht ein Ticket im Bereich.
  - Prüfung: review · Tickets im Bereich · manual

## Comments
