---
schema_version: 3
id: "pr-feature-opentelemetry-4915f3a"
title: "OpenTelemetry: herausfinden, ob und wofür es Minimap nützt"
stage: "ideation"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-27T19:45:01.570Z"
blocked_by: []
arbeitsstand: null
branch: "feature/opentelemetry"
base: "main"
worktree: ".claude/worktrees/feature-opentelemetry"
created_at: "2026-12-27T19:45:01.570Z"
updated_at: "2026-12-27T19:45:01.570Z"
github: null
---

# OpenTelemetry: herausfinden, ob und wofür es Minimap nützt

`pr-feature-opentelemetry-4915f3a` · noch nicht auf GitHub · Stufe: ideation

## Worum es geht

**Was:** Eine Research, ob der offene Standard OpenTelemetry zu Minimap passt: um Messwerte der Agenten zu empfangen, eigene Abläufe zu messen oder Daten auf Wunsch weiterzugeben. Gebaut wird noch nichts.

**Nutzen:** Wir entscheiden mit Belegen statt aus dem Bauch und bauen nichts doppelt, was Kosten und Systemmonitor schon können.

**Outcome:** Der Nutzer kann entscheiden: bauen, kleiner anfangen, zurückstellen oder lassen. Annahme: OpenTelemetry könnte zeigen, woran ein Lauf hängt und was er kostet, wo heutige Quellen Lücken haben.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/opentelemetry/issues/01-nutzen-und-eignung.md` · offen

## Von Hand prüfen

nichts

## Offen

- Die Research ist noch nicht begonnen.
- Bestehende Entscheidungen begrenzen den Spielraum: keine OpenTelemetry-Konfiguration in Claude Code (`kosten`), kein Netzwerkexport der Diagnose (`systemmonitor`).
- Die Zuordnung zum Epic „Integrations“ ist ein Vorschlag.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Neuer Bereich `.scratch/opentelemetry/` mit Spec und einem Research-Ticket; kein Code.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [ ] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

## Kommentare
