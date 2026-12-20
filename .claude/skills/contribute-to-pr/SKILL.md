---
name: contribute-to-pr
description: Sets up work on a GitHub pull request that is already claimed (label `owner:<login>`), without touching the claim: opens a worktree for its branch or reuses one, and writes its record in `.minimap/pull-requests/` with the user as contributor. Use when asked to contribute to, help on or work on a PR someone has claimed ("an PR mitarbeiten", "beim PR helfen", "Worktree für PR"). An unclaimed PR goes to `claim-pr`.
---

# Contribute to a claimed pull request

A claimed PR has an owner (`claimed` plus `owner:<login>`, see `claim-pr`). Contributing leaves that claim as it is: no labels change, no comment is posted, nothing is pushed. This skill only prepares the place to work: the **worktree** of the PR branch and the **record** `.minimap/pull-requests/<number>-<slug>.md` in it, with the user listed under `## Mitarbeit`. Run the steps in order; each ends on its criterion.

## 1. Find the PR and its claim

The argument is a number, URL or branch; without one, take the PR of the current branch (`gh pr view`) or ask.

```bash
gh pr view <pr> --json number,title,url,state,headRefName,headRefOid,isCrossRepository,maintainerCanModify,labels
gh api user --jq .login
```

- No `owner:` label: the PR is unclaimed. End here and offer `claim-pr`.
- `owner:<someone else>`: name the owner, then go on. Commits the user pushes land on the owner's branch, so they agree it with the owner first.
- `owner:<the user>`: already theirs; go on.

Done when: the PR is open, you know its head branch and head commit, its owner, and the user's login. A closed or merged PR ends the skill with that answer.

## 2. Open the workspace

Look for a checkout of the head branch first: `git worktree list --porcelain`. Reuse it when found; otherwise create one from the main checkout:

```bash
git fetch origin "pull/<number>/head:<headRefName>"   # also works for forks
git worktree add .claude/worktrees/pr-<number>-<slug> <headRefName>
git -C .claude/worktrees/pr-<number>-<slug> branch --set-upstream-to=origin/<headRefName>   # same-repo PRs only
```

Link `node_modules` from the main checkout (Windows: `mklink /J`, elsewhere `ln -s`) or run `npm install`. Before ever removing such a worktree, remove the junction first (`rmdir`), or git deletes the main checkout's `node_modules`.

Done when: the worktree's HEAD equals the PR's head commit, and its uncommitted changes, if any, are named. A reused worktree that is behind gets `git pull --ff-only`; one that diverged is reported, not reset.

## 3. Write the record

Use the script of `claim-pr` with `--contributor`: it refreshes the GitHub metadata, keeps the `claim` block of an existing record (or takes the owner from the label), keeps `## Übergaben` and adds one line `- <date> · <login> · <worktree>` under `## Mitarbeit`.

```bash
S=.claude/skills/claim-pr/pr-record.mjs
gh pr view <pr> --json "$(node $S --fields)" | node $S --contributor <login> --worktree <worktree, relative to the repo root> --dir <worktree>
```

Leave the file uncommitted. Whether it goes onto the owner's branch is the user's call; offer the commit in step 4.

Done when: the record exists in the worktree, `claim.owner` is still the owner, and `## Mitarbeit` names the user.

## 4. Report

Say in a short block: the worktree path, the branch and head commit, the owner, the record path (uncommitted), and for a fork without `maintainerCanModify` that the user cannot push to the branch. Then ask with `AskUserQuestion` how to go on: start the work in the worktree (recommended), or commit the record onto the PR branch first.

Done when: the user has the worktree and record paths and has chosen the next step.
