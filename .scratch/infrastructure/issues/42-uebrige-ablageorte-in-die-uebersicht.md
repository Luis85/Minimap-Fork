# 42: PR-Bericht und Lizenztexte in die Ordnung der erzeugten Dateien aufnehmen

**What to build:** Der PR-Bericht landet unter `artifacts/` statt zwischen den Paketen in `dist/`, und `npm run clean` zeigt auch die erzeugten Lizenztexte unter `build/licenses/`.

**Type:** task

**Status:** needs-triage

Seit infrastructure/40 gehören nach `dist/` nur Pakete der App, und `ENVIRONMENT.md` nennt für jede erzeugte Datei einen Ort. Zwei Stellen passen noch nicht dazu:

- Der Skill `pr-report` schreibt nach `dist/pr-report/` (`.claude/skills/pr-report/report.mjs` und `SKILL.md`).
- `build/licenses/` steht in der Tabelle in `ENVIRONMENT.md` und in `.gitignore`, fehlt aber in `GENERATED_ROOTS` (`scripts/lib/generated-files.mjs`). `npm run clean` zeigt den Ordner darum nicht.

## Abnahmekriterien

- [ ] `pr-report` schreibt nach `artifacts/pr-report/` und nennt den neuen Pfad in Ausgabe und Anleitung; `ENVIRONMENT.md` führt den Ort. Kein Skill und kein Skript schreibt sonst nach `dist/`, außer dem Paketbau.
  - Prüfung: standard · Lauf des Skripts mit Beispieldaten, dazu Suche nach `dist/` in `scripts/` und `.claude/` · manual
- [ ] `npm run clean` zeigt Größe von `build/licenses/`, löscht dort aber nichts. Der übrige Ordner `build/` mit den Symbolen der App bleibt für Git und Prüfwerkzeuge sichtbar.
  - Prüfung: standard · Test zu Anzeige und Ausschlusslisten · manual
- [ ] Der Regeltest `tests/lint/erzeugte-dateien.test.ts` hält Tabelle, `.gitignore` und Liste auch für diese Orte gleich.
  - Prüfung: standard · Gegenprobe: Ort aus der Liste nehmen, Test wird rot · manual

## Comments

25.12.2026 · Aus der Freigabeprüfung des App-Rahmens (PR #357), dort Befund REL-137 (P2). Der Stand kam mit #381 (infrastructure/40) nach `main`. Er gehört weder zum App-Rahmen noch zum Umbau und wird dort nicht behoben. Die Freigabe des Tickets bleibt beim Nutzer.

25.12.2026 · Selbst nachgesehen auf `main` (`b7c74b58d`), nicht ausgeführt.
