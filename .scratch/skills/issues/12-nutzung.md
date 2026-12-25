# 12: Nutzung je Skill

**What to build:** Übersicht und Editor zeigen, wie oft und wann ein Skill zuletzt lief und welcher Aufwand ihm zuzuordnen ist.

**Type:** task

**Blocked by:** 03, 05

**Status:** needs-triage

Plan: [Spezifikation](../spec.md) · D1, D12 · [Session-Daten](../research/maengel/session-daten.md)

## Abnahmekriterien

- [ ] Für Claude Code stehen Aufrufe und letzte Nutzung in der Übersicht.
  - Prüfung: standard · Fixtures aus echten Sessions ohne private Inhalte · manual
- [ ] Aufwand erscheint nur, soweit er dem Skill zuzuordnen ist, und ist als Teilwert erkennbar.
  - Prüfung: review · Session mit mehreren Skills · manual
- [ ] Fehlen Daten eines Anbieters, steht das als Wort da und nicht als Null.
  - Prüfung: standard · Anbieter ohne Skill-Daten · studio
- [ ] Das Auswerten schreibt nichts in die Daten der Agenten und bremst das Öffnen der Übersicht nicht.
  - Prüfung: review · viele große Sessions · manual

## Comments

25.12.2026 · Offen: „Läufe und Notizen seit der letzten Änderung“ aus dem Clickdummy (04).
