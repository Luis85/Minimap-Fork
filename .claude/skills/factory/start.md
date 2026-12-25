# Start: preflight, agreement, pilot

Steps 2 and 3 of [SKILL.md](SKILL.md), once per run.

## Preflight

First tell the user in one line which branches appear and that a writer runs on trial.

1. **Push for real.** The **working repository** is where all sessions push, the **target repository** holds the pull request. From the head of the pull request push `pr-<n>/stand` to the working repository, with the plan, the tickets and this skill on it. Refused: ask for access, or work in a fork. No push anywhere, no start. Never work around a refusal.
   Push right only in the fork: everything runs there, the target is only read, as remote `ziel` ([shared-rules.md](shared-rules.md)), and a run ends in a **transfer package** (prompt of release readiness). Only the user's own local session transfers it, after the user's go for the full commit.
   If the working repository is public, so are run files and `absprache.md`: tell the user, write nothing private.
2. **One throwaway writer** in an isolated worktree that commits something. Install, worktree and rights fail here once.
3. **What this machine breaks:** root account, Git version, no IPv6, missing tools. Run the tests that hit it once on `<main>`, list the known red ones in the build report ([run-files.md](run-files.md)) and push it to `stand`.
4. **No second builder:** no `autopilot: true` in the areas, no label `autopilot`, no remote branch `minimap/<area>/…`. The Autopilot does not know factory branches.
5. **`<main>`** merged. Read [learned.md](learned.md): did the last changes have their effect? Note it there.
6. **Waking:** once the first department runs, see its message arrive, and the scheduled task if one is agreed.

## Agreement

One message, one question, your recommendation at each point:

- **Departments** with task and number of writers (two per machine with four cores), and that each runs workflows with several subagents. Start with build, merge, review, improvement, release readiness.
- **Push targets for the whole run, as patterns:** `pr-<n>/stand`, `pr-<n>/stand-m*`, `pr-<n>/main-*`, `pr-<n>/pruefstand*` (merge), `pr-<n>/<area>-*` (build), `pr-<n>/befunde-*` (improvement), `pr-<n>/reviews` (review), `pr-<n>/release`, `pr-<n>/freigegeben` and the pull request's branch (release readiness), `pr-<n>/<department>` (product, UX, architecture, if a phase needs them), `factory/<undertaking>/<department>` (each its own).
- **Test bench:** a second draft pull request against `main`, only for CI, never ready, never merged. Merge pushes the unchanged `stand` to `pr-<n>/pruefstand`, then you open it; a red first run is explained before code goes on top.
- **Milestones,** who lifts each stop, and the three releases a cut needs.
- **Limits:** what the run may cost, at which share of the subscription nothing new begins (default 85 % of the week, counted for the whole account), and `maxUnreviewed` (default 4).
- **How the user follows it:** the control room; an hourly scheduled task or none.
- **Two exceptions to `AGENTS.md`:** several sessions work on one pull request, one writer per branch; `check:push` runs only before a push to a test bench or the pull request's branch.
- **Easings,** each only with an explicit yes; without it the stricter rule holds:
  - A green CI run on exactly the same commit replaces the local repeat in review. Local stays what CI leaves out, and once per milestone the full check.
  - Fixes of P2 and plain documents may enter `stand` before „mergebar“, with green checks. Never during a cut, never when they change criteria or decisions; review checks them afterwards.
  - A P0 or P1 that is already in `<main>` holds no milestone. It gets its own ticket instead of an entry in `findings` and is named openly in the release.
  - What the plan leaves open and can be undone is built as recommended and reported for objection. Rights, money, gates, deleting and effects outside always wait.

Write each permission into `absprache.md`: the user's words, the time, what it covers, what it does not, until when. In doubt the narrower reading holds. The user's wishes go there in their own words, and so does every filled-in prompt.

**A right that is missing later** the user gives in the session that needs it. You give them its title, its link and one sentence to paste. Never through the control room.

## Starting the departments

`create_session` for each: `source_url` is the working repository, `source_revision` is `pr-<n>/stand` (the default branch lacks the plan), `title` names number, department and undertaking, `prompt` comes from [departments.md](departments.md). Then send each the list of the others.

## Pilot

One package of two or three tickets that raises no question goes through build, merge, one run on the test bench and review until it is „frei“, while release readiness only questions the cut of the first packages. Then tell the user what it cost, the estimate for the whole and what the pilot changed in the prompts. Only then add writers.
