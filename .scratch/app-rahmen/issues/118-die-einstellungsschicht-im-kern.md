# 118: Die Einstellungsschicht im Kern

**What to build:** Eine Schicht im Kern mit `get`, `set` und `watch`: Sie prüft jeden Wert gegen seine Definition, beim Schreiben und beim Lesen aus einer Datei, schreibt als Einzige und meldet ein Ereignis je Änderung.

**Type:** task

**Blocked by:** 117

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 7 · Entscheidungen 10, 82, 101, 106

**Anforderungen:** A14, A28

## Abnahmekriterien

- [ ] `set` antwortet mit dem Wert oder einem Grund aus `unknown-key`, `invalid`, `not-allowed`, `failed`; ein Schreibfehler der Datei kommt als `failed` zurück.
  - Prüfung: standard · Test je Grund mit dem Fake des Ports · manual
- [ ] Ein ungültiger Wert in einer Datei fällt beim Lesen auf die Vorgabe; mit dem Merkmal „trägt Rechte“ auf den strengsten Wert (A28).
  - Prüfung: critical · Test mit beschädigter Datei je Fall · manual
- [ ] Jede Änderung meldet ein Ereignis im Ereigniskatalog, gleich aus welcher Tür sie kam.
  - Prüfung: standard · Test: Änderung über den Port, Ereignis beim Abonnenten · manual
- [ ] Ein Wert mit Geltung `app` liegt im Profil, einer mit `folder` im Projektordner unter `.minimap/`; Dateinamen und Fassungen kennt nur der Adapter.
  - Prüfung: standard · Test des Adapters; Grenztest: kein anderer Import der Dateinamen · manual
- [ ] Eine Datei neuerer Fassung wird nie überschrieben; Schreiben antwortet dann mit `failed`.
  - Prüfung: critical · Test mit einer Datei höherer Fassung · manual

## Comments
