# How the factory improves itself

Two circles. The run is never slowed down by the skill, and the skill never grants itself anything.

**During the run.** Each session keeps observations with time and evidence in the notes beside its run file. A rule that is missing goes into the prompts of this run at once, if work is blocked or the same finding comes twice; it may only make things stricter or clearer, never looser. The files of this skill stay as they are.

**After each milestone.** A fresh subagent, not a department, measures from Git, the run files and CI:

| Measure | How |
| --- | --- |
| Delivery to merge, merge to verdict | median, in minutes |
| Oldest package | age of the oldest that is begun and not „frei“ |
| Free at first review | packages without P0 or P1, of all |
| Found where | findings by first finder: writer's checks, merged checks, CI, review, release, user; P0 and P1 after „frei“ on their own |
| Wrongly reported | findings refuted, of all |
| Rework | fix merges per package |
| Idle | departments without work while P0 or P1 were open |
| Done twice | the same ticket, finding or diagnosis in two sessions; questions asked again |
| User had to ask | messages that asked for state, titles or an overview |
| Cost | `usage.cost_usd` from `get_session` per department, per released package |

It asks the departments one thing each: what cost time, what was missing, which rule helped, which did not. Then it proposes **at most three** changes, each with evidence, the measure it should move, and when it is checked.

**Trying a change.** Run the cases it touches in [evals.json](evals.json) in fresh context, with the old and the new text, three times each. Add a case for the failure that caused it. Keep it only if the new text does better and nothing else does worse. After a change to `factory-review`, one trial against a few planted bugs and false findings.

**Landing it.** Its own commit, reviewed like code, merged by the user. One line in [learned.md](learned.md), with date, model and pass rate of the cases, or „not run“. A rule that was there and not followed gets a check or is dropped, never another sentence; it goes only with this merge. A rule in means a rule out, or a reason why not; a test holds the size of each file. With each new model, leave one rule or department out on trial; what nobody misses goes.

**Only the user changes** permissions, push targets, gates, the three releases, budgets, hooks, CI, lists of exceptions, this section, the size limits and what an eval expects.

What concerns more than the factory goes to `improve-value-stream`; the retrospective of a pull request is `pr-retro`. It sees only the transcripts of its own machine, so every department leaves its look back in these notes before it is archived.
