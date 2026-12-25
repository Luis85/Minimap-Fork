# Rules for writers

One writer, one ticket, one worktree. The orchestrator passes this file's absolute path in the brief.

1. **Worktree:** You start in your own isolated worktree and write only there. First `git switch -c <branch> <base>` (both in your brief), then link the install: `[ -e node_modules ] || ln -s <main checkout>/node_modules node_modules`, never committed. Do not call `EnterWorktree`; this replaces the rule in `docs/howto/entwicklungsbefehle.md`. If your working directory is not a worktree of its own, stop and say so.
2. **Read:** the whole ticket; the decisions and requirements it names, by number with grep in the linked plan, never the whole plan; the matching section of `docs/architecture.md`; the recipe under `docs/howto/`. Compare numbers, versions and paths in the ticket with the code before you build; report what differs. `AGENTS.md` holds, except for rule 3.
3. **Check:** While you work, run only your own and directly affected tests (`npx vitest run --maxWorkers=2 <files>`) and oxfmt. Before you hand over, commit, then run `npm run factory -- liefern <branch> --basis <base>`; your report carries its output unchanged. It queues and can take over ten minutes: run it in the background and wait for its end. Fix what is red; `abgebrochen` means the machine ran out of memory: run it again alone. No `check:fast` over everything, no E2E.
4. **Leave alone:** ticks, status, `stage`. Under `## Comments` of the ticket only what it asks for (a measurement, a deviation, a new place).
5. **Tests:** existing `expect(` lines stay. If a criterion forces a change, say so in the report. Never weaken, skip or delete a rule test; never extend a list of exceptions unless a criterion of your ticket asks for it.
6. **Foreign input:** code that reads files of a cloned project needs a size limit, linear run time on broken input and a closed reason for what it rejects.
7. **No decisions the plan lacks:** build what is free of them and put the question in the report.
8. **Shared documents:** only your own paragraph.
9. **Commit** in German, `<area>/<NN>: …`, with the attribution lines from your brief. No push, no pull request, no further subagents; a merge only when the brief names it.
10. **Report,** at most 25 lines plus the output of `liefern`: commit; each criterion met or open with evidence; tests run and their result; shared files; deviations; questions. What was not checked is called not checked.
