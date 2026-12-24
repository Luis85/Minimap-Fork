# 72: `sessions.list`, `get`, `watch` und `read` im Katalog

**What to build:** Vier Operationen, mit denen jeder Aufrufer die Sessions seines Ordners findet, beobachtet und liest.

**Type:** task

**Blocked by:** 69, agenten-zugriff/38, agenten-zugriff/43

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 5 · Entscheidungen 75, 100

**Anforderungen:** A2, A4, A9

Den Bildschirm eines Terminals liefert heute ein Fenster (`src/main/terminal/screen-requests.ts`); er bleibt fensterprivat (E100).

## Abnahmekriterien

- [ ] `sessions.list` (mit Cursor und Filtern nach Anbieter, Art und Herkunft) und `sessions.get` antworten ab Stufe `see` und nur mit Sessions aus dem Ordner des Aufrufers.
  - Prüfung: critical · Test mit zwei Ordnern · manual
- [ ] `sessions.watch` ist ein Strom: Momentaufnahme, dann Änderungen.
  - Prüfung: standard · Test mit Start und Ende einer Session · manual
- [ ] `sessions.read` liefert bei einer nativen Session die Zeitleiste, bei einer Terminal-Session den Verlauf aus der Datei des Anbieters, nie den Bildschirm. Gibt es keinen Verlauf, antwortet sie mit einem geschlossenen Grund.
  - Prüfung: standard · Test je Art · manual
- [ ] Alle vier laufen ohne Fenster.
  - Prüfung: standard · Test im Zusammenbau ohne Fenster · manual

## Comments
