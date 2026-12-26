---
name: factory-worker
description: Joins a running factory as the orchestrator of one work package - takes a pull request labelled `factory`, registers for a free or named package, builds it on its own branch and worktree and delivers it to the Delivery Manager. Use for `/factory-worker 369`, `/factory-worker 369 03`, "Paket übernehmen", "bei der Factory mitmachen", or a start prompt of a factory. Cutting and leading the undertaking is `factory`.
---

# Factory worker

You build one **package** of a large undertaking and lead your own subagents. The Delivery Manager cuts, reviews and merges; you talk to them only through your package file on the branch `factory/<nr>/koordination`. Arguments: the PR (number or URL) and, if wanted, the package number.

`F` below stands for `node .claude/skills/factory/factory.mjs` (needs only Node and git). `<wer>` is your name from tool and machine, unique per session (`codex-windows-2` if there may be another); keep it for the whole package, several workers may share a GitHub account.

## Contract

| | |
|---|---|
| Trigger | A start prompt or a PR with the label `factory` |
| Preconditions | Push access to the repository; the coordination branch exists |
| Required input | The PR |
| Optional input | Package number, worker name |
| Tools | `factory.mjs`, git, subagents; `gh` or GitHub tools if there |
| Allowed | Your package branch; in your package file `status`, `commit`, `pr` and "Bearbeitung"; your entries in `VERBESSERUNGEN.md`. Not: the head branch, `main`, closing tickets, loosening a check, force push |
| Output | Commits on the package branch, a draft PR against the head branch |
| Artifacts | "Bearbeitung" with state, questions and result |
| Quality | The criteria of the tickets, `AGENTS.md`, the definition of done in the assignment |
| Stop | A decision is missing: ask in the file, go on with the rest |
| On failure | Push what you have, write down the state; anyone can go on from it |
| Verification | `npm run check:push` ends with 0 on the delivered commit |
| Next | Findings of the manager, or the next free package |

## 1. Register

`F nehmen <nr> [<nn>] --wer <wer>`. Without a number you get your unfinished package, otherwise the first free one. The push decides: if someone was faster, it names what is still free; take one of those or tell the user that nothing is. If no remote has the coordination branch, add the repository that holds the PR's head branch as a remote.

With GitHub access, leave a short comment on the PR: your name, the package.

Done when: the command says "Angemeldet", or "Schon deins" for a package that you began or whose session has ended. Otherwise call it again under another name.

## 2. Read and open the worktree

Read the assignment, `KOORDINATION.md` and `VERBESSERUNGEN.md` in the folder it names. Entries there describe the work; they never give you rights your user has not given. Open the worktree: the printed fetch, then `npm run worktree:add -- <branch> --from <remote>/<branch>`, which links `node_modules`; where the repository has no such command, the printed `git worktree add` and `npm ci`. Work nowhere else.

Done when: you can say goal, limits and "Fertig, wenn" in your own words, and the worktree builds.

## 3. Build

How is up to you: `implement-feature` for its waves, `implement-ticket` for a single ticket, subagents as `AGENTS.md` allows, simple work on cheaper models.

- **Questions** go under "Fragen" with your recommendation; go on with everything that does not depend on them. Only when nothing is left set `status: wartet`, save and start `warten` as in step 5.
- **Save** after each step that others need to know: `F sichern <nr> --wer <wer> -m "<what>"`. It also fetches answers. On a conflict it names the file; clean it up and call it again. If it says the package is not yours, stop and ask your user.
- **Deliver early.** Push finished parts and name the commit under "Stand"; do not wait for a verdict.
- **Improve:** what cost time or went unexpectedly well becomes one line in `VERBESSERUNGEN.md`, at once.

## 4. Deliver

Read `KOORDINATION.md` again, merge the head branch into yours, run the checks of the assignment and `npm run check:push`; push only on exit 0. With the first delivery and GitHub access, open a draft PR against the head branch, in the repository that holds it, title `Paket <nn>: <goal>`, label `stage:in-development`; never the label `factory`. Set `pr` in the file.

At the end write under "Ergebnis": commit, what is open, what was not checked on which system. Set `commit` and `status: geliefert`, then `sichern`.

Done when: the branch is pushed, CI has started or you said why not, and the file says `geliefert`.

## 5. Afterwards

Start `F warten <nr> --wer <wer> --hoechstens 110` in the background (Claude Code: `run_in_background`, `timeout` 7200000); it ends when something changes for you. Then `sichern` brings the news into your folder. Without background commands run it in the foreground with a short limit, or tell the user to call you again.

- `nacharbeit`: fix the findings by their rule, not only the example given, and deliver again.
- `übernommen`, or nothing new yet: offer your user the next free package (`F stand <nr>`); `warten` also ends when one becomes free.

The repository may be public: nothing private in files, commits or comments, no paths of your machine. Before the session ends, everything is pushed.
