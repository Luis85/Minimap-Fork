---
name: factory-worker
description: Joins a running factory as the orchestrator of one work package - takes a pull request labelled `factory`, registers for a free or named package, builds it on its own branch and worktree and delivers it to the Delivery Manager. Use for `/factory-worker 369`, `/factory-worker 369 03`, "Paket übernehmen", "bei der Factory mitmachen", a start prompt of a factory, or an increment handed over by `manage-product` or `deliver-pr`. Cutting and leading the undertaking is `factory`.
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
| Tools | `npm run werkbank`, `factory.mjs`, git, subagents, everything in [references/werkzeuge.md](references/werkzeuge.md); `gh` or GitHub tools if there |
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

Then look at your bench, in the worktree:

```bash
npm run werkbank -- <bereich/nn> …   # the tickets of your package
```

It says whether you can build here, how many writers fit, which tests prove nothing on this machine, which blockers are open, and which rules, recipes and tests belong to the paths your tickets touch. Read what it lists before the first change. "Erst beheben" comes first; a missing right or program you cannot get yourself is a question at once, not at the end. Prove early that you can push: the first small commit goes out before the big work.

Done when: you can say goal, limits and "Fertig, wenn" in your own words, the bench says "Bereit", and a push has worked.

## 3. Build

How is up to you: `implement-feature` for its waves, `implement-ticket` for a single ticket, subagents as `AGENTS.md` allows, simple work on cheaper models. Which tool answers which question, and what has cost other workers hours, is in [references/werkzeuge.md](references/werkzeuge.md).

One loop per ticket, small enough to keep the branch working all the time:

1. **Look** before you write: `npm run code-doku:suche -- <symbol>`, the recipe, a neighbour that already does it. Reuse it.
2. **Red:** a test that shows the missing behaviour, on the lowest level that can (`testing`).
3. **Green**, then tidy: names, duplicates, comments, docs in the same commit.
4. `npm run check:fast`; read the result before you commit.
5. **See it:** for anything a user sees, `live-check`. A green test does not show an ugly or confusing screen.
6. Tick only criteria you have evidence for, and write it below the criterion.

Before a delivery have the change read once by a fresh subagent that did not build it, and fix what it proves.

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

## Without a package

An increment or ticket can come straight from the one who leads the pull request, the Product Manager in daily work or a Delivery Manager, or from the user, without a coordination branch. Then steps 1 and 5 fall away, and the assignment ([references/auftrag.md](references/auftrag.md)) takes the place of the package file. If one of these is missing and you cannot infer it, ask before you start. Everything else holds: own worktree, bench, loop, `npm run check:push`. Your answer is the delivery: commits, results with numbers, open points with your recommendation, what was not checked on which system.
