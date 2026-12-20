---
name: sync-prs
description: Syncs the records in `.minimap/pull-requests/` with every open GitHub pull request: writes or refreshes one record per open PR (metadata, checks, claim from the `owner:` label), refreshes records of PRs that closed or merged since, and reports who holds what. Changes nothing on GitHub. Use when asked to sync, refresh or list the open PRs ("PRs synchronisieren", "offene PRs abgleichen", "wer arbeitet an welchem PR").
---

# Sync the open pull requests

Each PR has a **record** `.minimap/pull-requests/<number>-<slug>.md`: GitHub metadata as frontmatter, the description, `## Übergaben` and `## Mitarbeit` (see `claim-pr`, `contribute-to-pr`). This skill brings the records of the current checkout up to date with GitHub. It only reads GitHub: no labels, comments or pushes. Run the steps in order; each ends on its criterion.

## 1. Read GitHub

```bash
gh auth status
gh pr list --state open --limit 500 --json number --jq '.[].number'
```

Done when: you have the numbers of all open PRs. A failed `gh auth status` ends the skill with that answer.

## 2. Write the records

One `gh pr view` per PR. `gh pr list` with all fields hits GitHub's GraphQL node limit.

```bash
S=.claude/skills/claim-pr/pr-record.mjs
for n in <numbers>; do gh pr view $n --json "$(node $S --fields)" | node $S --sync || echo "failed $n"; done
```

With `--sync` the claim comes from the label `owner:<login>` (`status: "claimed"`, otherwise `"open"`). A record of the same owner keeps `since` and `worktree`, and every record keeps `## Übergaben` and `## Mitarbeit`.

Done when: every open PR has a record, and any PR that failed is named.

## 3. Refresh what closed

Records whose number is not in the list of step 1 belong to PRs that closed or merged since. Refresh each one the same way (`gh pr view <number> … | node $S --sync`), so its `state`, `merged_at` and `closed_at` are current. Keep the files: they hold the hand-over notes.

Done when: no record has `state: "open"` for a PR that GitHub no longer lists as open.

## 4. Report

Show one table of the open PRs: number, title, draft or ready, owner (or "frei"), checks (passing/failing/pending), review decision. Below it, list the PRs that closed or merged since the last sync, and records that changed owner. Then ask with `AskUserQuestion` whether to commit the records on the current branch (`PRs synchronisiert`), or to leave them uncommitted. Don't push.

Done when: the user has the table and has chosen whether to commit.
