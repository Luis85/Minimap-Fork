# 41: MCP zeigt eine Auswahl und zwei feste Werkzeuge

**What to build:** Der Server `minimap` nennt als Werkzeuge nur die Operationen mit dem Merkmal, dazu zwei feste Werkzeuge: Katalog durchsuchen und Operation aufrufen.

**Type:** task

**Blocked by:** 40, 39

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 1 · Entscheidungen 104

**Anforderungen:** A5, A26

## Abnahmekriterien

- [ ] `tools/list` nennt die Operationen mit dem Merkmal und die zwei festen Werkzeuge, sonst nichts.
  - Prüfung: standard · Test gegen einen Katalog mit Operationen mit und ohne Merkmal · manual
- [ ] Das Werkzeug „Operation aufrufen“ ruft jede Operation, für die die Stufe des Aufrufers reicht, durch dasselbe Tor; die Eingabe wird gegen das Schema geprüft, und die Gründe sind dieselben wie beim direkten Aufruf.
  - Prüfung: critical · Test: Aufruf ohne Stufe und mit ungültiger Eingabe antwortet wie die CLI · manual
- [ ] Das Werkzeug „Katalog durchsuchen“ liefert zu einem Wort die passenden Operationen mit Kennung, Beschreibung und Schema.
  - Prüfung: standard · Test mit drei Operationen · manual
- [ ] Tragen mehr als 40 Operationen das Merkmal, scheitert ein Test (A26).
  - Prüfung: review · Test zählt die Einträge des ausgelieferten Katalogs · manual

## Comments
