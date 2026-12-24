# 75: Agenten aus `.minimap/agents/` lesen

**What to build:** Die Agent-Runtime liest die Agenten einer Umgebung aus dem Projektordner, in beiden Formen des Profils, und führt sie als untätige Einträge.

**Type:** task

**Blocked by:** 74, 71, workflow-board/68

**Status:** needs-info — wartet auf das Schema des Agenten-Ordners (74)

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 6 · Entscheidungen 35, 36, 48, 97

**Anforderungen:** A16

## Abnahmekriterien

- [ ] Ein Agent als Datei und einer als Ordner erscheinen in der Agenten-Verwaltung; ein ungültiges Profil erscheint mit einem Grund als Wort und startet nichts.
  - Prüfung: standard · Test mit Fällen unter `fixtures/agents/` · manual
- [ ] Minimap verschiebt bestehende Dateien nie von selbst (E48).
  - Prüfung: critical · Test: Nach dem Lesen ist der Ordner unverändert · manual
- [ ] Journal und `work/` eines Agenten nimmt Minimap beim Anlegen des Ordners über eine `.gitignore` im Ordner aus.
  - Prüfung: standard · Test: neuer Agent, Datei vorhanden · manual
- [ ] Ein gelesener Agent führt nichts aus, bis er aktiviert ist.
  - Prüfung: critical · Test: geklonter Ordner mit Agent, kein Lauf, kein Takt · manual

## Comments
