---
schema_version: 3
id: "pr-delivery-system-f-pruefbefehle-8dc2a9e"
title: "Delivery System F: Prüfbefehle aus dem Projekt"
stage: "in-review"
assignees: []
collaborators: []
claim:
  status: "open"
  since: null
blocked_by: []
arbeitsstand: null
branch: "delivery-system/f-pruefbefehle-aus-dem-projekt"
base: "delivery-system/e-pr-skills-im-frischen-klon"
worktree: null
created_at: "2026-12-28T13:59:39.569Z"
updated_at: "2026-12-28T13:59:39.569Z"
github: null
---

# Delivery System F: Prüfbefehle aus dem Projekt

`pr-delivery-system-f-pruefbefehle-8dc2a9e` · noch nicht auf GitHub · Stufe: in-review

## Worum es geht

**Was:** Womit ein Projekt prüft, steht an einer Stelle in `ENVIRONMENT.md`. Die Skills zum Schneiden, Bauen und Belegen lesen es dort.

**Nutzen:** Die drei Skills funktionieren auch in Projekten ohne Minimap und ohne GitHub. Fehlt die Angabe, fragen sie einmal, statt einen Befehl zu erfinden.

**Outcome:** In einem fremden Projekt hat ein Agent damit ein Ticket geschnitten, gebaut und belegt. In einem zweiten ohne die Angabe hat er vor dem Bauen gefragt.

```mermaid
flowchart LR
  P[Plan] --> S[slice-tickets] --> I[implement-ticket] --> N[prove-pr-done]
  E[ENVIRONMENT.md, Abschnitt Prüfen] -.->|welcher Befehl| S & I & N
```

**Vorhaben:** Mehrere Factories vom Handy steuern

## Tickets

- `.scratch/delivery-system/issues/08-pruefbefehle-aus-dem-projekt.md` · vier von fünf Kriterien belegt

## Von Hand prüfen

- `ENVIRONMENT.md`, Abschnitt „Prüfen“: Stimmen die Befehle je Anlass?

## Offen

- Baut auf #9 auf und geht danach nach `main`.
- Ein echtes Ticket in diesem Projekt mit den geänderten Skills fehlt noch. Der Durchlauf mit zwei Factories kann es liefern.
- Nach den Korrekturen aus den zwei Proben lief keine dritte.
- Die übrigen Skills nennen weiter Befehle dieses Projekts. Sie folgen, wenn sich der Weg bewährt.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Nur `ENVIRONMENT.md`, drei Skills, Ticket, Akte und der Verlauf des Delivery Systems. Kein Code.
- Keine Prüfung entfällt. „Vor dem Push“ steht neu in `implement-ticket`; verlangt war es schon in `AGENTS.md`.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] Tests, die Doku, Skills, Tickets und Akten lesen
- [x] `npm run check:push`
- [x] `npm run quality:change` entfällt, kein Code geändert
- [ ] CI auf dem letzten Commit

</details>

## Kommentare
