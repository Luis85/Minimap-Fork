---
schema_version: 3
id: "pr-feature-wertstrom-73e0668"
title: "Wertstrom: von der Idee bis zur bewerteten Wirkung"
stage: "in-development"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-22T20:26:36.495Z"
blocked_by: []
arbeitsstand: null
branch: "feature/wertstrom"
base: "main"
worktree: ".claude/worktrees/feature-wertstrom"
created_at: "2026-12-22T20:26:36.495Z"
updated_at: "2026-12-22T20:26:36.495Z"
github: null
---

# Wertstrom: von der Idee bis zur bewerteten Wirkung

`pr-feature-wertstrom-73e0668` · noch nicht auf GitHub · Stufe: in-development

## Worum es geht

Der Wertstrom führt Arbeit von der Idee bis zur bewerteten Wirkung beim Nutzer. Ein Hauptworkflow verbindet sieben einzeln startbare Phasen mit elf Gates. Jeder Schritt ruft einen Skill, der auch allein läuft. Bisher deckten Workflows und Skills vor allem Umsetzung und Pull Request ab. Am Verhalten der App ändert sich nichts.

## Tickets

- `.scratch/workflows/issues/62-wertstrom.md`: gebaut, ein Kriterium offen (Lauf mit echten Agenten)
- `.scratch/workflows/issues/63` bis `69`, `.scratch/projektkarte/issues/09`: neue Tickets zu Produktlücken, offen

## Änderungen

- `.minimap/workflows/wertstrom*.bpmn`: acht Entwürfe und ihre veröffentlichte Fassung 1.0.0
- `.claude/skills/`: 15 neue Skills mit Vertrag, vorhandene unverändert
- `docs/wertstrom.md`, `docs/wertstrom/`: Bedienung, Schritte, Skills, Gates, Artefakte, Kennzahlen, Validierung, Produktlücken
- `npm run wertstrom:spur`: prüft Anforderungen, Tickets, Belege und Gates eines Plans, nur lesend
- `docs/agents/issue-tracker.md`: ein abgehaktes Kriterium bekommt seine Zeile `Beleg:`
- `AGENTS.md`, `GLOSSARY.md`: Einstieg, Begriffe „Wertstrom“ und „Gate“
- `vitest.config.ts`: zwei Tests mit vielen Dateizugriffen laufen in `node-io`

Entscheidungen 1 bis 5: `.scratch/workflows/specs/wertstrom.md`

## Prüfung

- [ ] `npm run check:fast`: Typen und oxlint liefen im vollen Lauf vor dem Merge von main grün, dazu gezielt 194 Tests danach; den Rest prüft die CI
- [ ] `node tests/e2e/run.mjs --affected`: lokal nicht gelaufen, keine Oberfläche geändert; prüft die CI
- [x] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unten begründet

Drei unabhängige Prüfungen durch Agenten ohne Vorwissen und eine Nachprüfung: Befunde behoben oder als Lücke vermerkt (`docs/wertstrom/validierung.md`).

## Von Hand prüfen

- Eine Phase mit einem kleinen Ticket und echten Agenten durchlaufen, am einfachsten „Wertstrom: Lieferung“ mit dem Profil `fast`

## Offen

- Noch kein Lauf mit echten Agenten. Die acht Szenarien liefen mit gestellten Antworten durch die echte Ablaufsteuerung.
- Vor dem ersten Start des Hauptworkflows muss jede Phase einmal selbst gestartet und freigegeben worden sein (workflows/64).
- Der Hauptlauf löst sich von seiner Phase nach einem Neustart der App oder einem blockierten Schritt und braucht dann einen Abgleich von Hand (workflows/66).
- `autopilot.bpmn` startet in der App nicht. Das bestand schon vorher (workflows/67).

## Kommentare
