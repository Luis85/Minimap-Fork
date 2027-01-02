# 12: Nutzung je Skill

**What to build:** Übersicht und Editor zeigen, wie oft und wann ein Skill zuletzt lief und welcher Aufwand ihm zuzuordnen ist.

**Type:** task

**Blocked by:** 05, 13

**Status:** needs-triage

Plan: [Spezifikation](../spec.md) · D1, D12, D15, D16, D22 · [Session-Daten](../research/maengel/session-daten.md)

## Abnahmekriterien

- [ ] Für Claude Code stehen Aufrufe und letzte Nutzung in der Übersicht. Gezählt werden vom Agenten gewählte und mit `/name` getippte Skills, auch in Subagenten; eingebaute Befehle zählen nicht.
  - Prüfung: review · Fixtures aus echten Sessions ohne private Inhalte, je Art ein Aufruf · manual
- [ ] Aufwand erscheint nur, soweit er dem Skill zuzuordnen ist, und ist als Teilwert erkennbar.
  - Prüfung: review · Session mit mehreren Skills · manual
- [ ] Für einen Skill ohne Fassung für Claude Code steht „keine Daten“, nie eine Null; gilt ein Skill auch für andere Agenten, steht „nur Claude Code“ dabei.
  - Prüfung: standard · nur Codex und Gemini, alle drei · studio
- [ ] Das Auswerten schreibt nichts in die Daten der Agenten und bremst das Öffnen der Übersicht nicht.
  - Prüfung: review · viele große Sessions · manual
- [ ] Der Editor zeigt Läufe und Notizen seit der letzten Änderung und davor; mehrere Speicherungen ohne Lauf dazwischen zählen als eine Änderung.
  - Prüfung: review · ohne Läufe, mit Läufen vor und nach mehreren Speicherungen · studio

## Comments

25.12.2026 · Entschieden: Vergleich vor und nach der letzten Änderung (D15); Speicherungen ohne Lauf dazwischen zählen als eine Änderung (D16).

25.12.2026 · Entschieden: Zahlen nur für Claude Code (D22). 03 blockiert dieses Ticket deshalb nicht mehr.
