---
stage: ready
---

# 47: Bug: Abbruch eines Antigravity-Turns lässt Kindprozesse laufen

**What to build:** Claude und Antigravity teilen einen Läufer für Print-Turns. Abbruch und Zeitlimit beenden den ganzen Prozessbaum; ist das Ende nicht bestätigt, heißt der Grund `unclear`.

**Type:** bug

**Status:** ready-for-agent

Aus der Architekturprüfung vom 2026-12-23 (Befund durch Lesen, vor der Änderung ein roter Test).

## Einstiegspunkte (Stand 2c058952d)

- `src/main/adapters/gemini-provider/turns.ts:81-191`: `terminateChild` trifft nur das direkte Kind; `printOutput` macht aus `unclear` ein `failed`.
- `src/main/adapters/platform/claude-print-process.ts:55-85,142-223`: Läufer mit Gruppe, `taskkill` und Bestätigung.

## Abnahmekriterien

- [ ] Abbruch und Zeitlimit beenden auch Kindprozesse von `agy`, unter Windows und Unix.
  - Prüfung: standard · Test mit echtem Kindprozess, vorher rot · manual
- [ ] Ein nicht bestätigtes Ende kommt als `unclear` bis zum Turn.
  - Prüfung: standard · Unit-Test · manual
- [ ] Ein Läufer für beide Anbieter; Umgebung und Eingabe sind Parameter, die Umgebungsliste von Claude und der Windows-Worker bleiben.
  - Prüfung: standard · bestehende Tests des Claude-Läufers ohne geänderte Erwartung grün · manual

## Comments
