---
name: sync-prs
description: Syncs the records in `.minimap/pull-requests/` with every open GitHub pull request: writes or refreshes one record per open PR (metadata, labels, checks, claim from the `owner:` label), refreshes records of PRs that closed or merged since, brings the repository's PR labels in line with `.minimap/pr-labels.json`, and reports who holds what. On GitHub it changes only label definitions, never a PR. Use when asked to sync, refresh or list the open PRs ("PRs synchronisieren", "offene PRs abgleichen", "wer arbeitet an welchem PR").
---

# Sync the open pull requests

Each PR has a **record** `.minimap/pull-requests/<number>-<slug>.md`: GitHub metadata as frontmatter, the description, `## Übergaben` and `## Mitarbeit` (see `claim-pr`, `contribute-to-pr`). This skill brings the records of the current checkout up to date with GitHub, and the repository's label definitions up to date with `.minimap/pr-labels.json`. It adds or removes no label on any PR, and writes no comment and no push. Run the steps in order; each ends on its criterion.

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

## 4. Sync the labels

`.minimap/pr-labels.json` is the one list of the PR workflow's labels (name, color, description) that the PR skills set. Compare it with the repository:

```bash
gh label list --limit 200 --json name,color,description
```

A label of the list that is missing, or differs in color or description, is created or updated; nothing else is touched (no deletes, and the per-person `owner:<login>` and `contributor:<login>` labels stay as they are):

```bash
node -e "for (const l of require('./.minimap/pr-labels.json')) console.log([l.name, l.color, l.description].join('\t'))" |
  while IFS=$'\t' read -r name color description; do gh label create "$name" --color "$color" --description "$description" --force; done
```

Then check the labels on the open PRs against the rules in `AGENTS.md` (### Pull requests) and list, without changing them: a PR with `claimed` but no `owner:` label or the other way round, more than one `owner:`, `done` together with `ready-for-review`, `ready-for-review` on a draft, `ready-for-dev` together with `claimed`.

Done when: every label of the list exists on GitHub as the list says, and every conflict on an open PR is named.

## 5. Report

Show one table of the open PRs: number, title, draft or ready, owner (or "frei"), labels, checks (passing/failing/pending), review decision. Below it, list the PRs that closed or merged since the last sync, records that changed owner, the labels created or updated in step 4 and the label conflicts. Then ask with `AskUserQuestion` whether to commit the records on the current branch (`PRs synchronisiert`), or to leave them uncommitted. Don't push.

Done when: the user has the table and has chosen whether to commit.
