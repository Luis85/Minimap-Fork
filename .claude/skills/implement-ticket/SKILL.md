---
name: implement-ticket
description: Takes a ticket whose clickdummy or grilling is done to a reviewed implementation in its own worktree, as orchestrator with subagents. Use when asked to implement ("umsetzen", "implementieren") a ticket after its clickdummy, or offered as the follow-up of ui-clickdummy.
---

# From decided ticket to reviewed implementation

You are the **orchestrator**: you decide, brief, verify and talk to the user. Subagents read and write code. Work the steps in order; each ends on its criterion. Without subagents do their part yourself, except the review of step 6: that needs someone who did not build. If there is nobody, say in the hand-over that the review was not independent.

## Commands of the project

How this project checks stands in `ENVIRONMENT.md`, section "Prüfen": one row per occasion. Below, a name in quotes such as "Beim Arbeiten" means the command of that row. Put the commands themselves into the briefs, because a subagent does not know the table.

- The base branch of step 2 decides which commands count. A ticket that changes the section "Prüfen" is still checked with the commands of the base, and the hand-over names the change.
- "keiner" or a missing row: skip that check and say so in the hand-over.
- No section "Prüfen": ask the user once which command checks the project, and offer to write the section. Never invent a command.
- A document or skill named below that the project does not have: go on without it and name it in the hand-over once. `CLAUDE.md` or `AGENTS.md` then sets the standard alone.
- No row for worktrees: `git worktree add -b <branch> <folder> <base>`, with a `<folder>` that Git ignores or beside the project (neither possible: `.claude/worktrees/<name>`, entered in `.git/info/exclude`), and `git worktree remove <folder>`; install the dependencies there as `setup` in `ENVIRONMENT.md` says.

## 1. Gate

Read `CLAUDE.md`, the ticket, its area's `spec.md` or `specs/<topic>.md`, and `GLOSSARY.md`.

Done when: the clickdummy ticket (if any) is `resolved`, every decision the ticket relies on is numbered in the plan, and each acceptance criterion is checkable. Otherwise grill the open points first (one round, recommended answer per question).

A clickdummy built with the Werkbank (`.scratch/<area>/prototype/<topic>/`, see `ui-clickdummy`) already holds its drafts as `.vue` files in the app's styling. Brief the writer to move such a draft to `src/renderer/src/components/<area>/` (renamed, texts into the catalog, logic into pure modules, tests added) instead of writing the screen anew, and to import nothing from `.scratch/` or `scripts/clickdummy/`.

## 2. Base and worktree

Find where the code the ticket builds on lives: its blockers may be implemented on another session's branch, not on the PR branch (`git worktree list`, `git log <branch> --oneline`, the blockers' `**Status:**`/`stage`). Another session's worktree is read-only for you.

Ask the user, with a recommendation, which branch to start from and where the result goes (PR branch now, or merge later). Then create the worktree for the branch `feature/<area>-<NN>-<slug>` from that base ("Worktree anlegen"). A single ticket whose branch already exists from `slice-tickets` is built on that branch. Merge the PR branch in if the ticket files live only there. A ticket branch without a pull request runs the expensive checks of step 6 locally; offer `start-pr "<ticket title>" in-development` for it (branch, worktree, record and draft in one, in place of the command above). The PR the result goes to moves to `in-development` with `stage-pr`.

Done when: the worktree builds on the code the ticket needs, and the user has said where the result goes.

## 3. Triage

Set `**Status:** ready-for-agent`. Cut criteria to what exists on this base (a criterion about a feature from an unbuilt ticket moves to that ticket). Where the plan contradicts what the existing code already does, put the conflict to the user as one question; record the answer in the plan and the ticket. A decision the user took stays as they took it until they change it. Commit.

Offer research (`mattpocock-skills:research`, background agent, primary sources) when the ticket raises questions other products have answered; apply only the proposals the user picks.

Done when: the ticket is `ready-for-agent`, every criterion is buildable here, and no decision was changed without the user.

## 4. Survey

Dispatch a read-only `Explore` subagent (`model: sonnet`): every entry point the change touches with file:line, which ones must keep today's behaviour, where guards and prompts sit, and every unit and E2E test that asserts the old behaviour. From it, cut the work into **parts**: pieces that touch different files and can be built side by side (for example pure logic, main process, UI, docs).

Done when: the survey names the entry points and the tests to change, and you have the parts with the files each touches.

## 5. Implement

One writer subagent per part (`model: opus`; `sonnet` for a part that only changes text, docs, catalog entries or one small file). Parts that share a file go to the same writer. Several writers run in parallel, as many as the **resource budget** (`CLAUDE.md`) allows, each in its own worktree and branch `<branch>-<part>` from the ticket branch ("Worktree anlegen", on a PR its form for a PR); one writer works in the ticket worktree itself. Each brief carries:

- the workspace: first step `EnterWorktree` (`ToolSearch select:EnterWorktree`) with `path` set to the writer's worktree, every shell call starting with `cd <worktree> &&`, absolute file paths, no other worktree. A hook blocks Write and Edit outside the session's own worktree and shell calls start there again, so without this the writer works in your checkout. Redirected output goes to `artifacts/logs/` and scratch files to `artifacts/tmp/` in that worktree;

- the rule in your own words, with the cases that must stay as they are;
- the survey's map, marked "verify before relying on it";
- files another session is editing: add functions there rather than rework them, to keep the merge small;
- the process: **red** first on the pure logic, then stores, then rewrite tests of the old behaviour (move guard coverage to cases where something really leaves, never drop it), then E2E, then the plan text the ticket names;
- only the fast checks during the build: "Beim Arbeiten", sized to the budget, and "Einzelner Test" for the touched test files; never the full run, E2E or coverage, which run once at the end. A timeout under load in an unrelated test is re-run alone and both results are reported;
- small German commits `<area>/<NN>: …` with the attribution line, no `--no-verify`, no push, ticket status untouched;
- a report: files, design choices, test counts, exact command results, what it did differently and why.

Merge the part branches into the ticket branch; a conflict goes back to the writer of the later branch. Remove merged part worktrees together with their branch ("Worktree entfernen"). Then run "Beim Arbeiten" on the ticket branch.

Done when: every writer has reported with commit hashes, all parts are merged and that check is green.

## 6. Verify and review

Now the expensive runs, once. They come from CI: locally run only "Vor dem Review" and "Vor dem Push", push the ticket branch to its pull request (a draft is enough) and wait for its gate ("Tor der CI"; "Closing implementation tickets" in `docs/agents/issue-tracker.md`). Without CI or a pull request to push to (step 2), or on request, run "Alles" locally instead, side by side only as far as the resource budget allows. When the branch carries unmerged work of another session, tell its findings apart from your own. A failure belongs to the change unless it also fails on the branch start (a detached worktree at that commit, checked only now that something failed) or the full stage passes on rerun; passing alone does not clear it.

In parallel, fresh reviewer subagents (`model: opus`, read-only) get the ticket, the plan and the commit range, not your conclusion: one for the **spec** (every acceptance criterion), one for **standards** (`CLAUDE.md`, `docs/coding-guidelines.md`, the sections of `docs/architecture.md` for the layers touched). They report findings ranked P0–P2, each with file:line and a failure scenario.

Send failures and P0/P1 findings back to the writer of the part they belong to (`SendMessage`), one fix at a time, with "Beim Arbeiten" after each.

Done when: no P0/P1 finding is open and every failure is fixed or shown to fail without the change.

## 6a. Improve and polish

One pass over the ticket's change: the `simplify` skill on the commit range (reuse, duplication, names, dead code); for a screen, run the app (`run` skill), screenshot it at 1280 and 1030 px and compare it with the clickdummy and `DESIGN.md`, fixing gaps with the `impeccable` skill (`polish`). Then the expensive runs of step 6 once more.

A pass without a finding needs no commit and no second run.

Done when: what the pass changed is committed, its CI run (or, without CI, "Alles") is green, and "Vor dem Review" adds no finding of this change.

## 7. Hand over

Tick the met criteria, set `stage: verify` (review column; a ticket without frontmatter gets `---\nstage: verify\n---` above its title; see "Closing implementation tickets" in `docs/agents/issue-tracker.md`), keep the status, and add a comment with the command results and any flake. Commit. Push or merge only as the user decided in step 2. The ticket's worktree stays until its branch is merged; remove it earlier only when the user wants to check the branch out.

Done when: the ticket sits in the review column and the user has the branch, the results, and what is left to check by hand.
