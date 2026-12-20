# 32: „Als Skill speichern …“ in der Bibliothek

**What to build:** Das Menü einer Definition bietet „Als Skill speichern …“, „Skill aktualisieren …“ und „Skill entfernen …“ mit Dialog (Ziele, Sprache, Diff, Befunde), und die Zeile zeigt den Zustand als Wort.

**Type:** task

**Blocked by:** 31

**Status:** ready-for-agent

Plan: [workflows-als-skills](../specs/workflows-als-skills.md) · S10, S12, S15–S17 · Einstieg `src/renderer/src/components/workflows/` (Library), `src/renderer/src/workflows/library.ts`, Texte in `src/shared/i18n/de/` und `en/`

## Abnahmekriterien

- [ ] Die Einträge stehen nur bei veröffentlichten Definitionen; „Skill aktualisieren …“ und „Skill entfernen …“ nur, wenn ein Ziel eingerichtet ist.
  - Prüfung: standard · Menü bei Entwurf, veröffentlicht ohne und mit Skill · studio
- [ ] Der Dialog wählt die Ziele nach den verbundenen Anbietern vor (Claude: `.claude/skills/`; Codex, Gemini und andere: `.agents/skills/`), jedes abwählbar; die Sprache ist mit der der App vorbelegt.
  - Prüfung: standard · Vorwahl mit je einem verbundenen Anbieter · studio
- [ ] Der Dialog zeigt den Diff je Ziel und die Befunde aus 30; Formfehler sperren „Speichern“, Hinweise nicht. Keine erklärenden Sätze, Status als Wort.
  - Prüfung: review · Fokus im ersten Feld, Fokus kehrt nach dem Schließen zurück, Diff sichtbar · studio
- [ ] Die Zeile der Definition zeigt *aktuell*, *veraltet* oder *abweichend*; bei zwei Zielen mit verschiedenem Zustand den ungünstigeren.
  - Prüfung: standard · je Zustand ein Bildschirmfoto · studio
- [ ] Eine E2E-Journey speichert einen veröffentlichten Workflow als Skill, veröffentlicht eine neue Fassung, sieht *veraltet* und aktualisiert nach Diff.
  - Prüfung: review · Journey nach `docs/howto/e2e-journey.md`, Fake-Anbieter · manual

## Comments

20.12.2026 · Übergabe an den Autopilot.
