---
name: intake-work
description: Takes any request into the value stream (idea, feature, bug, existing requirement, refactoring, security fix, UX feedback, spike, release, maintenance) - finds what already exists, classifies type and risk, recommends a workflow profile and an entry point, and creates or reuses the one artifact that carries the work. Use when new work arrives, when it is unclear where to start, or when asked to triage a request ("Anliegen aufnehmen", "wo fangen wir an", "einordnen", "Wertstrom starten").
---

# Take a request into the value stream

One request becomes one **subject**: the file that carries it from here on, either a plan (`.scratch/<area>/specs/<plan>.md`) or a ticket. Everything later links to it; nothing is copied. The user chooses profile and entry point; you recommend.

## Contract

| | |
|---|---|
| Trigger | A new request, or work without a clear starting point |
| Preconditions | The repository has `.scratch/` and `docs/agents/issue-tracker.md` |
| Required input | The request: text, or a path to an idea, plan, ticket or issue |
| Optional input | Wanted profile, area, deadline |
| Tools | File reading and search; `gh` read-only when it answers |
| Allowed | Create or extend an idea, a plan or a ticket. Not: product code, labels, push |
| Output | Subject path, type, risk, recommended profile and entry point, each with a reason |
| Artifacts | `.scratch/ideen/NN-<slug>.md`, the plan, or a ticket with `needs-triage` |
| Quality | No duplicate of existing work; every risk answer has a reason; unknown stays "unbekannt" |
| Stop | The request matches work someone else claims: name it and ask |
| On failure | GitHub does not answer: go on with local files and say so |
| Verification | The subject exists and opens at the returned path; the user confirmed profile and entry |
| Next | The entry point's skill, or `run-value-stream` |

## 1. Look for what exists

Search ideas (`.scratch/ideen/`), area specs, plans, tickets, `docs/adr/`, records in `.minimap/pull-requests/` and, when it answers, `gh pr list --search`. A hit is reused.

Done when: you can name the closest existing artifact, or say that there is none and where you looked.

## 2. Classify

- **Type:** idea, feature, extension, bug, refactoring, security, UX, spike, proof of concept, release, maintenance.
- **Risk**, one word and one reason each: reversible? touches stored data, a contract (IPC, extension API, file format), rights or secrets? how many areas? is the problem proven, and is the solution known?

| Finding | Profile |
|---|---|
| Users are blocked or data is at risk in a published version | `hotfix` |
| Problem or solution unclear; idea, spike, proof of concept | `discovery` |
| New contract, data migration, security boundary, more than two areas, or hard to undo | `komplex` |
| Known problem and solution, one area, reversible, no contract, data or rights touched | `fast` |
| Everything else | `standard` |

The first matching row wins. A security fix is never `fast`.

Done when: type, each risk answer and the profile have a reason.

## 3. Choose the entry point

The first phase whose exit gate is not yet proven: `discovery` (G1, G2), `loesung` (G3 to G5), `verfeinerung` (G6), `lieferung` (G7 to G9), `release` (G10), `wirkung` (G11), or `hotfix`. An existing accepted plan enters at `verfeinerung`, a ready ticket at `lieferung`. Gates: `docs/wertstrom/gates.md`.

Done when: every skipped gate has either existing evidence (linked) or a reason why this work does not need it.

## 4. Create the subject

- **Idea without a feature:** the idea file (format in `docs/agents/issue-tracker.md`), then a plan in the area it would change.
- **Plan:** from [plan-template.md](plan-template.md), only the sections known today; list it in the area's `spec.md`.
- **Bug, maintenance, small change:** a ticket. It needs no plan; its gates go under `## Comments`.

Write profile, entry point and skipped gates with reasons into `## Gates`. Work that needs a branch goes through `start-pr` first.

Done when: the subject exists and holds nothing the user did not say or a source does not show.

## 5. Confirm

Show subject, type, risk, profile, entry point and skipped gates in one table and ask the user to confirm or change profile and entry point.

Done when: the user has answered and `## Gates` says what they chose.
