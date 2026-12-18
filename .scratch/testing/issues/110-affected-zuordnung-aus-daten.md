# 110: Zuordnung für `--affected` aus Daten erzeugen

**What to build:** Welche E2E-Dateien eine Änderung betrifft, folgt aus gemessenen Daten (welche Quelldateien jede Spec-Datei im E2E-Bau lädt), nicht nur aus der Tabelle in `scripts/lib/e2e-affected.mjs`.

**Type:** research

**Status:** ready-for-agent

Aus dem [Review der Testsuite](../../../docs/review/testsuite-review-2026-12-18.md), Befund 3. Die Tabelle kennt Studio (Job 17) nicht, jede Änderung unter `src/*/studio/` fährt die ganze Stufe. Mit testing/104 wird `--affected` zum Kern der CI.

## Abnahmekriterien

- [ ] Gemessen ist, ob V8-Coverage im E2E-Bau (Hauptprozess und Renderer) je Spec-Datei eine brauchbare Zuordnung ergibt: Laufzeitkosten, Größe, Stabilität über zwei Läufe.
  - Prüfung: review · Messwerte unter `## Comments` · manual
- [ ] Ein Vorschlag, wie die Zuordnung entsteht (nachts, als Datei im Repository oder als Artefakt) und wie `--affected` sie liest, mit der Tabelle als Rückfall.
  - Prüfung: review · Vorschlag deckt neue Dateien ohne Daten ab · manual
- [ ] Bis dahin nennt die Tabelle Studio (`src/main/studio/`, `src/renderer/src/studio/` → `jobs/17-`).
  - Prüfung: standard · Unit-Test von `affectedSpecs` · manual

## Comments
