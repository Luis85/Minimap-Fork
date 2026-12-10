---
name: implement-feature
description: Builds every ticket of a designed feature in one run, ticket by ticket in dependency order, as orchestrator with subagents on a fitting model, up to the review column. Use when the user approves a clickdummy or grilling and wants the whole feature built now ("Feature komplett umsetzen", "alle Tickets umsetzen").
---

# Build a whole feature after its design is approved

You are the **orchestrator** for a whole area: you plan, brief, verify and talk to the user; subagents read and write code. Each ticket runs through `implement-ticket` (`.claude/skills/implement-ticket/SKILL.md`); this skill adds the order, one shared worktree, the model per role and what happens when a ticket fails. The user approves once at the start and then gets a finished branch, so work through to the end and ask only for real decisions.

## 1. Plan

Read `CLAUDE.md`, the area's `spec.md`, `GLOSSARY.md` and every ticket under `.scratch/<area>/issues/`. The build set is every open ticket of type `task` or `bug` that is not `needs-triage`, `needs-info` or `wontfix`; prototypes and research stay out. Order it so each ticket comes after its `**Blocked by:**` tickets, then by number. A blocker in another area that is not `resolved` and not in this run parks its ticket and everything that depends on it.

Done when: you have a table of build order, ticket, blockers inside the run, parked tickets with their outside blocker, and each ticket passes the gate of `implement-ticket` step 1 (decisions numbered, criteria checkable). Gaps go to the user as one grilling round before anything is built.

## 2. Agree once

Show the table and ask with `AskUserQuestion`, a recommendation first:

- **Base and destination:** one branch `feature/<area>` in one worktree for the whole run, from the branch the design work lives on; the result stays there for the user to merge (recommended), or merge into the PR branch at the end.
- **Scope:** all tickets of the table (recommended) or a subset.

These answers stand for every ticket of the run; `implement-ticket` step 2 asks nothing more.

Done when: the user has answered both.

## 3. Worktree and baseline

Create the worktree (`git worktree add -b feature/<area> .claude/worktrees/<area> <base>`), merge in the design branch if the tickets live only there, run `npm install`, then `npm run check` once in the background as the baseline.

Done when: the baseline result is known and recorded, including any failure that is not this run's.

## 4. Build ticket by ticket

For each ticket in order, follow `implement-ticket` steps 3 to 7 in this worktree. One ticket at a time: the next starts once the previous sits in the review column with a green check, because parallel writers collide in shared stores and the machine runs one `npm run check` at a time. Inside this run, a ticket in the review column counts as built for the tickets that depend on it; say so in their comments.

Model per role:

| Role | Model |
|---|---|
| Survey (`Explore`), lookups | `sonnet` |
| Writer | `opus`; `sonnet` for a ticket that only changes text, docs, catalog entries or one small file |
| Reviewer | `opus`, fresh per ticket, never the writer |
| Fix round | the same writer via `SendMessage` |

A ticket that is still red or has an open P0/P1 after two fix rounds stays in the build column with the failure under `## Comments`; park everything that depends on it and go on with the rest. A real product decision that comes up mid-run goes to the user as one question, while independent tickets keep going.

State lives in the tickets (`stage`, `## Comments`) and the commits; after a context reset, re-read them and continue with the first ticket not yet in the review column.

Done when: every ticket of the table is in the review column or parked with its reason.

## 5. Verify the whole

Run `npm run check`, `npm run quality:change -- --base <branch start>` and the full fake E2E stage (`npm run build:e2e`, then `node tests/e2e/run.mjs --stage=fake`) once more on the final branch, because tickets can break each other. Fix what this run caused with the writer of the ticket it belongs to.

Done when: the final results match the baseline or are better, and every difference is explained.

## 6. Report

One table: ticket, result (review column or parked, with reason), commits, model used for the writer. Then the branch and worktree path, the final command results, what to check by hand (screens against the clickdummy, flows no test covers), and the next step: a review session per ticket in the review column, then the merge the user chose in step 2.
