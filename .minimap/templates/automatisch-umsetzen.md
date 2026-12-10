---
name: "Ticket umsetzen mit /implement-ticket"
description: "Autopilot: Ticket im eigenen Worktree mit /implement-ticket umsetzen, ohne Rückfragen, danach in Verify."
entries:
  - auto-ticket
default:
  - auto-ticket
---

/implement-ticket {{file}}

You are working without me: the Autopilot started you in this ticket's worktree, which Minimap already created. These answers apply instead of questions:

- Step 2: run `npm install` first; this fresh worktree has no node_modules. You are already in the ticket's worktree: do not create another worktree and do not switch branches. The base is the current HEAD, the result stays on this branch, no merge, no push.
- Never run two `npm run check` at once (the machine has 7 GB): if another one is running, wait until it has finished.
- Ask only on real ambiguity; the session then waits for me.
- Step 7: hand over as described there: tick the met criteria, set stage: verify, add the command results under "Comments", commit. No push, no merge.
- If `npm run check` is red at the end, do not set stage: verify: leave the ticket in its column and write the output under "Comments".
