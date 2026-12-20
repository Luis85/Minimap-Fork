---
name: update-pr
description: Brings a GitHub pull request's description in line with `PULL_REQUEST_TEMPLATE.md`: adds missing sections, fills each section from the PR's current state (commits, tickets, check results, CI), keeps what people wrote by hand, and updates the PR after showing the diff. Use when a PR's description is out of date or doesn't follow the template, after new commits land on a PR, or when asked to update or refresh a PR ("PR aktualisieren", "Beschreibung nachziehen", "PR-Text an die Vorlage anpassen").
---

# Update a pull request's description

The description follows `PULL_REQUEST_TEMPLATE.md` in the repository root: its `##` headings are the sections, in that order, and its HTML comments say what each section holds. This skill changes only the description; code, tickets and labels stay as they are. Run the steps in order; each ends on its criterion.

## 1. Read template and PR

```bash
gh pr view <pr> --json number,title,url,state,isDraft,body,headRefName,baseRefName,headRefOid,commits,statusCheckRollup,labels
```

Read `PULL_REQUEST_TEMPLATE.md` from the PR's head branch (`git show origin/<headRefName>:PULL_REQUEST_TEMPLATE.md`), falling back to the default branch. Without a template, end here and say so.

Done when: you have the template's sections with their comments, and the PR's body split at its `##` headings.

## 2. Match the sections

Map each heading of the body to a template section by name. Same name: that section. A body section with no match (for example an older `## Prüfung` under another name) is mapped by content when it plainly holds the same thing, otherwise kept as is below the template sections. A template section the body lacks is new.

Done when: every template section has its body text or is marked new, and every unmatched body section is placed.

## 3. Fill each section

Gather the current state once: commits since the base (`git log origin/<base>..origin/<head> --oneline`), changed files (`gh pr diff <pr> --name-only`), tickets the PR names (`.scratch/<area>/issues/NN-*.md` in body, branch and commits) with `**Status:**` and `stage`, the CI run of the head commit (`gh pr checks <pr>`), and check results recorded in the tickets' `## Comments`.

Then per section, following the template's comment:

- Text a person wrote stays. Correct only what the state contradicts (a ticket now in review, a check now green), and say what you changed.
- Lists the state determines (tickets with their stand, changed parts, checks) are rewritten from the state.
- Check boxes are ticked only with evidence on the head commit: a green CI job, or a result recorded for that commit. A check you cannot see stays unticked.
- A section with nothing to say gets `nichts`. Keep the template's HTML comments out of the result.

Done when: every section has its new text and each change has a reason.

## 4. Show and update

Show the user the diff of old and new description, section by section. Write the new text to a file and update on their yes:

```bash
gh pr edit <pr> --body-file <file>
```

If the PR has a record (`.minimap/pull-requests/`), refresh it with `pr-record.mjs --sync` (see `sync-prs`) and offer to commit it.

Done when: the description on GitHub matches the template's sections in order, or the user declined.
