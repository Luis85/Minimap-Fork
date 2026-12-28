---
schema_version: 3
id: "pr-feature-solution-architekt-db70b8c"
title: "Solution Architektur: Zielarchitektur prüfen und in Schritten bauen lassen"
stage: "in-development"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-28T13:05:51.265Z"
blocked_by: []
arbeitsstand: null
branch: "feature/solution-architekt"
base: "feature/zielarchitektur-umbau-tickets"
worktree: ".claude/worktrees/feature-solution-architekt"
created_at: "2026-12-28T13:05:51.265Z"
updated_at: "2026-12-28T13:05:51.265Z"
github: null
---

# Solution Architektur: Zielarchitektur prüfen und in Schritten bauen lassen

`pr-feature-solution-architekt-db70b8c` · noch nicht auf GitHub · Stufe: in-development

## Worum es geht

**Was:** Ein weiterer Agent im Team, die Solution Architektur. Er verantwortet das Architekturdokument samt Entscheidungen und Plänen, vergleicht den Code regelmäßig damit, schreibt einen Verbesserungsplan und lässt die Zielarchitektur in kleinen Schritten bauen. Dazu gehören sein Ablauf, ein Befehl, der zeigt, was fällig ist, und ein wöchentlicher Workflow.

**Nutzen:** Bisher merkt niemand von selbst, dass Dokument und Code auseinanderlaufen: Das Ziel wurde zuletzt vor über 4000 Commits geprüft, und sechs Ziele haben kein Ticket. Danach steht an einer Stelle, was fällig ist und welcher Schritt als Nächstes lohnt.

**Outcome:** Annahme – Dokument und Code bleiben beieinander. Erkennbar daran, dass der Befehl nach einer Runde nichts Fälliges nennt und die Zahl der Regeln ohne Prüfung (heute 27 von 59) von Bericht zu Bericht sinkt.

```mermaid
flowchart LR
  Z[Zielarchitektur] --> P[Konformitätsprüfung]
  C[Code] --> P
  P --> V[Verbesserungsplan]
  V -->|Reihenfolge mit dem Produktmanagement| U[Umsetzung baut einen Schritt]
  U --> C
  P -->|Ziel überholt?| N[Nutzer entscheidet]
  N --> Z
```

**Vorhaben:** neben der Roadmap

## Tickets

Keine; Auftrag des Nutzers vom 28.12.2026.

## Von Hand prüfen

- `npm run architektur` aufrufen und mit dem Abschnitt „Zielarchitektur“ vergleichen.
- Den Agenten in der Inbox ansehen und freigeben; er darf dort nur lesen.
- Den Workflow „Architektur: Konformität prüfen“ im Editor ansehen, veröffentlichen und einschalten.

## Offen

- Agent, Skill und Workflow sind noch nicht in einer echten Runde ausprobiert; die erste Konformitätsprüfung steht aus.
- Der Workflow ist ein Entwurf. Ohne Einschalten prüft nichts von selbst.
- #396 (Integration Management) ändert dieselben Zeilen zu Rollen und Skills; wer als Zweiter kommt, führt sie zusammen.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- `.minimap/agents/solution-architect.md`; Produktmanagement, Delivery Management und Umsetzung dürfen ihn ansprechen.
- Skill `steer-architecture` mit Vorlagen für Bericht und Architekturakte; er nutzt `target-architecture`, `slice-tickets` und `foundation-review`.
- `scripts/architektur/`: Regeln, Lesen und Ausgabe getrennt; liest nur. `scripts/werkbank/lesen.ts` gibt dafür `ticketDatei` heraus.
- `.minimap/workflows/architektur-konformitaet.bpmn`: Zeitplan alle sieben Tage, eigener Worktree, endet bei einem Menschen.
- Glossar: Solution Architekt, Konformitätsprüfung.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] Zugehörige Unit-Tests: 209 von 209, Regeltests aus `check:push`: 32 von 32
- [x] Format über alles; ESLint, oxlint und Typen für die eigenen Dateien
- [x] `npm run quality:change -- --base origin/feature/zielarchitektur-umbau-tickets`: kein sicherer neuer Befund, einer aus geschätzter Coverage
- [x] `npm run workflows -- pruefen architektur-konformitaet`: 0 Fehler
- [ ] `npm run check:push`: nicht am Stück gelaufen; oxlint über das ganze Projekt brach auf dem Rechner ab
- [ ] `node tests/e2e/run.mjs --affected`: nicht gelaufen, an der App ändert sich nichts
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

## Kommentare
