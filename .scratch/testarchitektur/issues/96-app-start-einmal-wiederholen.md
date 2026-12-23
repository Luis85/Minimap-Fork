# 96: E2E: App-Start nach Zeitüberschreitung einmal wiederholen

**What to build:** Läuft der Start der App im E2E in die Frist, versucht ihn das Gerüst einmal neu und hält das im Ergebnis fest.

**Type:** task

**Status:** needs-triage

Anlass: [Retro zu PR #278](../../../docs/retros/pr-claude-sandbox-projekt-9ca4c4-ef5e7c0.md). In einem Lauf mit 228 Fällen scheiterte einer an der Frist von 30 s in `tests/e2e/support/harness.mjs`; allein lief er danach zweimal durch.

## Abnahmekriterien

- [ ] Nur eine Zeitüberschreitung beim Start wird wiederholt, kein anderer Fehler
  - Prüfung: standard · Test mit beiden Fällen · manual
- [ ] Vor dem zweiten Versuch ist der erste Prozess beendet und das Profil frei
  - Prüfung: standard · kein Prozess bleibt übrig · manual
- [ ] Der Bericht nennt jede Wiederholung
  - Prüfung: standard · Zeile im Ergebnis · manual

## Comments
