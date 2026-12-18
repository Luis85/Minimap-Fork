# 11: Session mit Epic verknüpfen

**What to build:** Eine Session, die „Neue Session in diesem Epic“ startet, wird mit ihrem Epic verknüpft, damit ihre Kosten im Epic zählen statt unter „Ohne Ticket“.

**Type:** task

**Status:** needs-triage

## Abnahmekriterien

- [ ] Die Verknüpfung steht als `sessions: ["<id>", …]` im Eintrag des Epics unter `epics` in `.minimap/workflow.json`, wie `sessions:` in der `spec.md` eines Features. Das Board schreibt den Schlüssel in fester Reihenfolge nach `description` und behält ihn beim Speichern der Konfiguration. Das Format ist in `docs/agents/issue-tracker.md` beschrieben (Abschnitt `workflow.json`, Feld `epics`).
- [ ] Ohne `.minimap/workflow.json` (nur lokale Konfiguration) steht die Liste im Epic-Eintrag der lokalen Konfiguration.
- [ ] „Neue Session in diesem Epic“ schreibt die ID der neuen Session dorthin, sobald sie bekannt ist. Andere Wege, eine Session mit einem Epic zu verknüpfen, gibt es vorerst nicht.
- [ ] Der Sessions-Reiter bleibt ohne Epics (workflow-board, Entscheidung 14); die Verknüpfung dient nur den Kosten und dem Board.
- [ ] Ein Epic, das gelöscht wird, gibt seine Sessions an „Ohne Ticket“ zurück. Unbekannte Session-IDs schaden nicht.
- [ ] Gelesen wird mit einem Valibot-Schema; eine ungültige Liste fällt auf leer zurück. Unit-Tests für Lesen, Schreiben und den Start aus dem Epic.

## Comments

- 2026-12-18: Entschieden vom Nutzer: Kosten sollen auch je Epic zählen, einschließlich der Sessions, die aus einem Epic starten. Bisher hängen diese an nichts (workflow-board/57).
- 2026-12-18: Entschieden vom Nutzer: Ablage in `.minimap/workflow.json` am Eintrag des Epics (`sessions`). In Kauf genommen: die geteilte Datei ändert sich bei jeder Session aus einem Epic, was Konflikte in Git geben kann.
