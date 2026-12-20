---
name: claim-pr
description: Claims a GitHub pull request for the user (labels `claimed` and `owner:<login>`), opens a worktree for it or reuses one, summarizes its state and offers the next steps toward merge. Use when asked to claim, take over, pick up or continue a PR ("PR übernehmen", "PR beanspruchen"), or to hand a claimed PR on to someone else.
---

# Claim a pull request

A **claim** says on GitHub who works on a PR right now: the label `claimed` plus `owner:<login>`. One owner at a time, so two people never push to the same branch. The claim travels with the PR; the worktree is local to this machine. Run the steps in order; each ends on its criterion.

## 1. Find the PR

The argument is a number, URL or branch; without one, take the PR of the current branch (`gh pr view`) or ask. Read it once:

```bash
gh pr view <pr> --json number,title,url,state,isDraft,author,headRefName,headRepositoryOwner,baseRefName,labels,mergeable,mergeStateStatus,reviewDecision,statusCheckRollup,body
gh api user --jq .login
```

Done when: the PR is open and you know its head branch, base, labels and the user's login. A closed or merged PR ends the skill with that answer.

## 2. Claim it

Read the labels:

- `owner:<login>` of the user: already theirs, go on.
- `owner:<someone else>`: someone holds it. Show who and since when (`gh api "repos/{owner}/{repo}/issues/<number>/events" --jq '.[]|select(.event=="labeled")|[.label.name,.actor.login,.created_at]'`) and ask the user whether to take it over. Take over only on their yes: remove the other owner label and leave a comment naming the takeover.
- no owner: claim it.

Labels missing in the repository are created first (`gh label list --search claimed`), then set:

```bash
gh label create claimed --color FBCA04 --description "Someone is actively working on this PR"
gh label create "owner:<login>" --color C5DEF5 --description "Claimed by <login>"
gh pr edit <pr> --add-label claimed --add-label "owner:<login>"
```

Done when: `gh pr view <pr> --json labels` shows `claimed` and exactly one `owner:` label, the user's.

## 3. Open the workspace

Look for a checkout of the head branch first: `git worktree list --porcelain`. Reuse it when found; otherwise create one from the main checkout:

```bash
git fetch origin "pull/<number>/head:<headRefName>"   # also works for forks
git worktree add .claude/worktrees/pr-<number>-<slug> <headRefName>
git -C .claude/worktrees/pr-<number>-<slug> branch --set-upstream-to=origin/<headRefName>   # same-repo PRs only
```

Link `node_modules` from the main checkout (Windows: `mklink /J`, elsewhere `ln -s`) or run `npm install`. Before ever removing such a worktree, remove the junction first (`rmdir`), or git deletes the main checkout's `node_modules`.

Done when: the worktree's HEAD equals the PR's head commit (`gh pr view <pr> --json headRefOid`), and its uncommitted changes, if any, are named. A reused worktree that is behind gets `git pull --ff-only`; one that diverged is reported, not reset.

## 4. Summarize

Gather, then report in a short block:

- **State:** draft or ready, mergeable or conflicting, behind base by how many commits (`git rev-list --count <head>..origin/<base>`).
- **CI:** passing, failing (names of failing checks), pending.
- **Review:** decision, unresolved threads (`gh api graphql` with `repository(owner,name){pullRequest(number){reviewThreads(first:100){nodes{isResolved}}}}`), latest hand-over comment if there is one.
- **Tickets:** tickets the PR names (`.scratch/<area>/issues/NN-*.md` in body or branch), with `**Status:**`, `stage` and unticked criteria.
- **Work:** commits since base, local uncommitted changes.

Done when: every bullet has a value or "none".

## 5. Offer the next step

Pick the options that fit the state, recommended first, and ask with `AskUserQuestion`:

| State | Option |
| --- | --- |
| conflicts or far behind base | Merge `origin/<base>` into the branch and resolve |
| failing CI | Diagnose the failing check |
| unresolved review threads | Address the comments |
| draft, ticket criteria still open | Continue the ticket (`implement-ticket`) |
| draft, criteria met, CI green | Mark ready (`gh pr ready`) and move the ticket to the review column (`docs/agents/issue-tracker.md`) |
| ready, approved, green | Tell the user it is ready to merge; the merge is theirs |
| work stops here | Hand over (below) |

Done when: the user chose, and you started that step or ended the skill on their word.

## Hand over

When the user stops on the PR without finishing it:

1. Commit and push the work in progress.
2. Comment on the PR: what is done, what is open, the next concrete step, and anything the next person must know (`gh pr comment <pr> --body-file -`).
3. Release the claim: `gh pr edit <pr> --remove-label claimed --remove-label "owner:<login>"`.
4. Keep the worktree unless the user asks to remove it (junction first, see step 3).

Done when: the branch is pushed, the comment is on the PR and both labels are gone.
