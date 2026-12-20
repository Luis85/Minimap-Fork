# 08: Rücknahme je Turn

**What to build:** Lässt sich ein Turn einer nativen Session samt seinen Dateiänderungen zurücknehmen (B6), und wer ist dafür zuständig: der Composer in native-agent-sessions oder die Prüfung der Änderungen?

**Type:** research

**Status:** ready-for-agent — später

[Spec](../spec.md) (H6, Lücke „Steuerung durch den Menschen“) · [B6 der Recherche](../research/freehand/uebernahme.md#übernahme-je-baustein) · [native-agent-sessions](../../native-agent-sessions/spec.md)

## Abnahmekriterien

- [ ] Je Anbieter (Claude, Codex, Ollama) ist festgehalten, ob der Vertrag Zurückspulen oder Rücknahme eines Turns kennt, mit Quelle. Bei Ollama schreibt Minimap die Dateien selbst (G3 in [ollama-integration](../../ollama-integration/spec.md)); dort ist zu prüfen, ob Minimap den Stand vor dem Turn selbst festhalten kann.
  - Prüfung: standard · Quellen mit Datum · manual
- [ ] Ein Vorschlag nennt den zuständigen Bereich und ob Dateiänderungen über den Worktree-Diff (ADR 0023) zurückgenommen werden.
  - Prüfung: review · Vorschlag ohne Eingriff in die Schleife (H1) · manual

## Comments

- 2026-12-20, Triage: `ready-for-agent`, später. Ollama ist in die Recherche aufgenommen (Kriterium 1): Dort schreibt Minimap die Dateien selbst, jedes Schreiben fragt mit Diff (G3 in [ollama-integration/spec.md](../../ollama-integration/spec.md)). Überschneidung: „Datei-Checkpoints mit Vorschau auf die betroffenen Dateien“ stehen als spätere Parität in [native-agent-sessions/code-work.md](../../native-agent-sessions/code-work.md) (Zeile 74); die Recherche nimmt das auf, statt einen zweiten Plan anzulegen.
