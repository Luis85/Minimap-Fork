---
schema_version: 3
id: "pr-feature-teststufen-a1ac586"
title: "Teststufen: billig im Entwurf, teurer bis zum Merge"
stage: "design"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-23T14:45:59.997Z"
blocked_by: []
arbeitsstand: null
branch: "feature/teststufen"
base: "main"
worktree: ".claude/worktrees/feature-teststufen"
created_at: "2026-12-23T14:45:59.997Z"
updated_at: "2026-12-23T14:45:59.997Z"
github: null
---

# Teststufen: billig im Entwurf, teurer bis zum Merge

`pr-feature-teststufen-a1ac586` · noch nicht auf GitHub · Stufe: design

## Worum es geht

Plan für gestufte Tests: Ein Push auf einen Entwurf kostet heute rund 90 Runner-Minuten, fast so viel wie ein bereiter PR. Künftig prüft jede Stufe nur, was dort entschieden wird: Entwurf billig, bereiter PR vollständig unter Linux, Windows, macOS und Stryker nachts. Lokal teilen sich alle Sessions eines Rechners den Speicher, auch auf 8 GB.

Dieser Stand enthält nur Plan und Tickets, keine Änderung an CI oder Skripten.

## Tickets

- `.scratch/testarchitektur/issues/97-uebergabe-test-wackelt.md`: offen
- `.scratch/testarchitektur/issues/98-nachtlauf-gruen-bekommen.md`: offen
- `.scratch/testarchitektur/issues/99-suite-entwurf.md`: offen
- `.scratch/testarchitektur/issues/100-suite-doku.md`: offen
- `.scratch/testarchitektur/issues/101-warteschlange-je-rechner.md`: offen
- `.scratch/testarchitektur/issues/102-check-push-leicht.md`: offen
- `.scratch/testarchitektur/issues/103-plattform-suite.md`: offen
- `.scratch/testarchitektur/issues/104-suite-bereit.md`: offen
- `.scratch/testarchitektur/issues/105-nacht-und-woche.md`: offen
- `.scratch/testarchitektur/issues/106-stryker-nachts.md`: offen
- `.scratch/testarchitektur/issues/107-pflichtpruefung.md`: offen

## Änderungen

- **Plan:** `.scratch/testarchitektur/specs/teststufen.md` mit Messwerten, Anforderungen A1 bis A10, Suites und Reihenfolge
- **ADR 0023:** Nachtrag, als geplant gekennzeichnet
- **Verweise:** `testarchitektur/79`, `testing/103`

## Prüfung

- [x] `npm run wertstrom:spur -- .scratch/testarchitektur/specs/teststufen.md`: jede Anforderung hat ein Ticket, G3 ist offen
- [ ] `CI grün` auf dem letzten Commit

## Von Hand prüfen

- Entscheidungen 7 bis 10 im Plan: Vorschläge, noch nicht bestätigt

## Offen

- Die Umsetzung wartet auf den Merge von [PR #332](https://github.com/MichaelKayos/Minimap/pull/332).
- Die Zielwerte sind geschätzt.
- `CI grün` als Pflichtprüfung kann nur der Eigentümer des Repositorys einstellen.

## Kommentare
