# 07: Ein Werkzeug mit Code im eigenen Prozess ausführen

**What to build:** Die Laufzeit führt ein aktiviertes Werkzeug je Aufruf in einem eigenen `utilityProcess` aus, mit Zeitgrenze und Grenze der Ausgabe.

**Type:** task

**Blocked by:** 06, agent-harness/10

**Status:** needs-info — wartet auf den angenommenen ADR

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 8 · Entscheidungen 56, 57, 58, 60, 103

**Anforderungen:** A21, A26, A27

## Abnahmekriterien

- [ ] Jeder Aufruf läuft in einem eigenen `utilityProcess` mit dem Arbeitsordner des Agenten als Verzeichnis; die Fuse `runAsNode: false` bleibt, und kein `node` im PATH wird vorausgesetzt.
  - Prüfung: critical · Test im gepackten Build unter Windows, macOS und Linux · manual
- [ ] Nach 60 Sekunden oder 1 MB Ausgabe (Startwerte) beendet die Laufzeit den Prozess und antwortet mit einem geschlossenen Grund; es bleibt kein Prozess zurück.
  - Prüfung: critical · Test mit einer Endlosschleife und mit zu großer Ausgabe, je System · manual
- [ ] Ein nicht aktiviertes Werkzeug führt die Laufzeit nie aus.
  - Prüfung: critical · Test: Hash stimmt nicht, kein Prozess startet · manual
- [ ] Für Minimap hat das Werkzeug nur den Weg durch das Tor mit der Stufe des Aufrufers.
  - Prüfung: critical · Test: Operation über der Stufe wird abgewiesen · manual
- [ ] Ein Werkzeug nutzt nur der Agent, der es geschrieben hat; es lädt keine Pakete von außen (E58, E60).
  - Prüfung: standard · Test mit einem zweiten Agenten und mit einem `import` eines Pakets · manual

## Comments
