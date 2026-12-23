---
stage: build
---

# 96: E2E: App-Start wiederholen und Folgefehler vermeiden

**What to build:** Läuft der Start der App im E2E in die Frist, versucht ihn das Gerüst einmal neu und hält das im Ergebnis fest. Scheitert ein Fall, stört sein Rest den nächsten nicht.

**Type:** task

**Status:** ready-for-agent

Anlass: [Retro zu PR #278](../../../docs/retros/pr-claude-sandbox-projekt-9ca4c4-ef5e7c0.md). In einem Lauf mit 228 Fällen scheiterte einer an der Frist von 30 s in `tests/e2e/support/harness.mjs`; allein lief er danach zweimal durch. In einem späteren Lauf endete die absichtlich abgestürzte App nicht in 20 s (`restartApp`). Ihre Sandbox blieb liegen, und daran scheiterte auch der nächste Fall; der zweite Lauf war grün.

## Abnahmekriterien

- [ ] Nur eine Zeitüberschreitung beim Start wird wiederholt, kein anderer Fehler
  - Prüfung: standard · Test mit beiden Fällen · manual
- [ ] Vor dem zweiten Versuch ist der erste Prozess beendet und das Profil frei
  - Prüfung: standard · kein Prozess bleibt übrig · manual
- [ ] Endet der abgestürzte Prozess nicht in der Frist, beendet ihn das Gerüst, und der nächste Fall beginnt ohne Reste
  - Prüfung: standard · Fall mit hängendem Prozess, danach ein Sandbox-Fall · manual
- [ ] Der Bericht nennt jede Wiederholung
  - Prüfung: standard · Zeile im Ergebnis · manual

## Comments
