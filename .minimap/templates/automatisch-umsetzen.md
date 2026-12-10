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

- Step 2: you are already in the ticket's worktree. Do not create another worktree and do not switch branches. The base is the current HEAD, the result stays on this branch, no merge, no push.
- Ask only on real ambiguity; the session then waits for me.
- Step 7: hand over as described there: tick the met criteria, set stage: verify, add the command results under "Comments", commit. No push, no merge.
- If `npm run check` is red at the end, do not set stage: verify: leave the ticket in its column and write the output under "Comments".
