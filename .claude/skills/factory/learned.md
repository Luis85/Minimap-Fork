# What the factory learned

One line per change. Read in the preflight; fill in the last column at the next run and drop what proved itself. No names, branches or figures of a run. **Kind:** `missing`, there was no rule; `not followed`, there was one: see [improve.md](improve.md). **Evals:** model and pass rate, old against new text; „not run“ means the change is not proven.

| Date | Kind | What happened | Change | Should show in | Evals | Effect |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-25 | missing | Push to the main repository refused after setup | Real push in the preflight, transfer package without access | no late change of plan | not run | open |
| 2026-12-25 | missing | Two writers failed on their worktree and used many tokens without code | Throwaway writer in the preflight | failed writers | not run | open |
| 2026-12-25 | missing | The main session built, merged, decided and wrote this skill; deliveries lay unread | The Art-Director neither builds nor merges | merge to verdict | not run | open |
| 2026-12-25 | missing | CI saw no built code for a long time because open findings held the push | The test bench runs with open findings; only the pull request is gated | found where | not run | open |
| 2026-12-25 | missing | Many type errors and static findings surfaced after the merge | Checks on the merged state | found where | not run | open |
| 2026-12-25 | missing | Two bundles started in two sessions; a list of owners appeared later | Run files with one writer each, owner named with the finding | done twice | not run | open |
| 2026-12-25 | missing | Most messages repeated the state | Messages carry only commit and request | messages per package | not run | open |
| 2026-12-25 | missing | The user asked for titles, then for an overview | Titles at the start, computed status page | user had to ask | not run | the page showed packages only; the user missed the whole and a summary |
| 2026-12-25 | missing | A large pull request landed in `main` and collided unnoticed | `main` is checked after every package | conflicts per merge | not run | open |
| 2026-12-25 | missing | A full round of release checks ran on a commit with a known P0 | Final releases only without P0 and P1 and with green CI | rework | not run | open |
| 2026-12-25 | missing | The first status page said that most packages were checked while a small part of all tickets was built | Control room: summary, whole undertaking in tickets, what the user must do, buttons to decide and steer | user had to ask | not run | open |
| 2026-12-25 | missing | Talks with the user held building and merging, because one session did all three | Own build session, own merge department for all pull requests, Art-Director only leads | merge to verdict, idle | not run | open |
| 2026-12-25 | missing | A package was merged minutes before review said „not yet“; three sessions sent deliveries to one busy merger | One merge queue with one owner; fixes in re-check wait for the verdict | rework | not run | open |
| 2026-12-25 | missing | The keyword `ultracode` had no effect in a session started by another one | The prompt allows workflows in words | failed starts | not run | open |
| 2026-12-25 | not followed | Red rule tests, types and complexity surfaced after the merge although the rules said to check first | `factory -- liefern` before every delivery and on the merged state | found where | not run | open |
| 2026-12-25 | missing | Finished tickets of the next milestone waited on their own branches; the same conflicts were solved twice | One collecting branch per milestone, up to five deliveries per check | delivery to merge | not run | open |
| 2026-12-25 | not followed | One cut went round under several commits; one was called „frei“ with a red test | `factory -- schnitt`, `cut` in one file, eight steps | commits named as the cut | not run | open |
| 2026-12-25 | missing | A push target missing in the prompts held finished tickets up | Push targets once, as patterns; later rights in the session that needs them | questions about push targets | not run | open |
| 2026-12-25 | missing | Results came only when the slowest writer was done; a stopped run was built anew | One `factory-build` run per chain, `resumeFromRunId`, `checked` | commit to push | not run | open |
| 2026-12-25 | missing | A P0 was found only by using the product; a missed criterion did not hold a package | `use`, `open` and a second look without findings in `factory-review` | found after „frei“ | not run | open |
| 2026-12-25 | missing | Packages that review held did not count as begun; building outran review | One limit for begun work, longest queue first | age of the oldest package | not run | open |
| 2026-12-25 | missing | Rules only read were gone after compaction; a replacement could not see what ran | `shared-rules.md`, `handover` | minutes until a replacement commits | not run | open |
| 2026-12-25 | not followed | Answers of the user lay unread and were asked for again; most messages repeated the state | Clicks first in every round, one receiver, a fixed list of what wakes someone | messages per ticket, questions asked twice | not run | open |
| 2026-12-25 | missing | Cost was known only afterwards; decisions came after building had begun | Pilot package, limits agreed at the start, no writer on an open decision | cost per released package | not run | open |
| 2026-12-25 | missing | Fixes covered the reported example, not the rule; several rounds followed | `rule` in every finding, all callers, fresh inputs | rework | not run | open |
| 2026-12-25 | missing | In a fork the cut was checked against the fork's `main`, which stands still | `<main>` is that of the target repository, read through a second remote | conflicts after a cut | not run | open |
| 2026-12-25 | missing | Tickets built during a cut started from the wrong branch and were checked against it | `$SAMMEL` in every prompt | delivery to merge | not run | open |
| 2026-12-25 | missing | Shortening the skill dropped two rules that only the evals noticed | Evals with the old and the new text before landing, three tries each, answers graded blind | cases that fail after a rewrite | cases that pass every try: old 19 of 27; new 25, after adding the two rules back 27. 14 of the 27 were written with the new text | open |
| 2026-12-25 | missing | The agreed share of the subscription stood only in the rules; the page said „Läuft“ above it, and an empty quota turned green once nobody measured | `quotaLimit`, `costLimit` in `lauf.json`, both on the page | begun after the limit | not run | open |
