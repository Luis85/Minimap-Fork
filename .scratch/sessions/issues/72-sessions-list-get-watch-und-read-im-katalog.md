# 72: `sessions.list`, `get`, `watch` und `read` im Katalog

**What to build:** Vier Operationen, mit denen jeder Aufrufer die Sessions seines Ordners findet, beobachtet und liest.

**Type:** task

**Blocked by:** 69, agenten-zugriff/38, agenten-zugriff/43

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 5 · Entscheidungen 75, 100, 148, 199

**Anforderungen:** A2, A4, A9

Den Bildschirm eines Terminals liefert heute ein Fenster (`src/main/terminal/screen-requests.ts`); für Fenster, CLI und MCP bleibt er fensterprivat (E100), ein Gerät liest ihn über `remote.screen` (E148, agenten-zugriff/60).

## Abnahmekriterien

- [ ] `sessions.list` (mit Cursor und Filtern nach Anbieter, Art und Herkunft) und `sessions.get` antworten ab Stufe `see` und nur mit Sessions aus den Ordnern des Aufrufers: für `owner`, `external` und `minimap-agent` genau einer, ein Gerät liest die Sessions aller Ordner des Profils und ist an keinen Ordner gebunden (E148). Für ein Gerät öffnet der Kern dabei keinen Ordner (E199).
  - Prüfung: critical · Test mit zwei Ordnern und einem Aufrufer mit beiden · manual
- [x] `sessions.watch` ist ein Strom: Momentaufnahme, dann Änderungen.
  - Prüfung: standard · Test mit Start und Ende einer Session · manual
  - Beleg: test · session-handlers.test.ts liest Momentaufnahme, Start und Ende aus dem Tor ohne fremde Umgebung · 16bfacb70e
- [x] `sessions.read` liefert bei einer nativen Session die Zeitleiste, bei einer Terminal-Session den Verlauf aus der Datei des Anbieters, nie den Bildschirm. Eine Grenze für Zahl und Länge der Beiträge ist Eingabe. Gibt es keinen Verlauf, antwortet sie mit einem geschlossenen Grund.
  - Prüfung: standard · Test je Art und mit Grenze · manual
  - Beleg: test · session-handlers.test.ts prüft beide Arten, die letzte Anbieterkennung, Grenzen und no-history · 16bfacb70e
- [x] Alle vier laufen ohne Fenster.
  - Prüfung: standard · Test im Zusammenbau ohne Fenster · manual
  - Beleg: test · session-handlers.test.ts verbindet alle vier Handler mit Tor und Register ohne Fenster · 16bfacb70e

## Comments

26.12.2026, Codex. Die vier Leseoperationen gehen durch das Tor. Die Proben in `session-handlers.test.ts` prüfen zwei Umgebungen, Cursor, Verlauf und Änderungen, `face-parity.test.ts` vergleicht die Antworten der Aufrufe. Offene Abhängigkeit bei Kriterium 1: Erst agenten-zugriff/49 (Schritt 11) führt `device` als Aufrufer ein. Empfehlung: Den profilweiten Leseweg mit der Geräteprüfung dort anschließen. Bis dahin bleibt jeder Aufruf auf seine eigene Umgebung begrenzt.

Kriterium 1 bleibt wegen des Gerätezugriffs in agenten-zugriff/49 (Paket 13) offen. Die Eingrenzung auf eine Umgebung und der Cursor sind in session-handlers.test.ts geprüft.
