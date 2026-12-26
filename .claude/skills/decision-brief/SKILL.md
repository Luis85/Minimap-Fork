---
name: decision-brief
description: Prepares one strategic or hard-to-undo product decision for the user as a short brief with evidence, real options, consequences and a recommendation, and records the answer. Use when a decision has several defensible answers, costs weeks, changes the roadmap or cannot be undone easily ("Entscheidungsvorlage", "bereite die Entscheidung vor", "welche Option", "soll ich A oder B"). A yes-or-no question with an obvious default belongs into the chat; the state of the whole project is `manage-product`; an architecture decision is an ADR.
---

# Prepare a decision

The user decides, you make it easy to decide well: they should be able to answer after one minute, and find the reason again in three months.

## Contract

| | |
|---|---|
| Trigger | A decision only the user can take, with at least two defensible options |
| Input | The question; optional: options and a date |
| Allowed | Read everything, write the brief. Not: start on an option before the answer |
| Artifact | `docs/entscheidungen/<YYYY-MM-DD>-<slug>.md` from [references/vorlage.md](references/vorlage.md) |
| Quality | Every number has its source; every option could really be chosen; doing nothing is one of them |
| Stop | The evidence that would decide is missing and cheap to get: get it first |

## Steps

1. **Name the decision** in one question, and what makes it due now. Several questions are several briefs.
2. **Gather evidence**: `npm run lagebild`, `npm run ueberblick`, plans, code, a dry run. Keep proven, assumed and unknown apart. Look for what speaks against your first idea.
3. **Set out two to four options**, doing nothing included: what the user gets, what it costs, what can go wrong, how to get back. Efforts only with a basis; otherwise say what drives them.
4. **Recommend one**, with the reason, and name what would change your mind.
5. **Show it**: question, recommendation, the options as a table with at most three columns, what happens after each answer. The file holds the rest.
6. **Record the answer**: `status`, `entschieden`, the choice and the reason in the user's words. Then carry it into the roadmap (`keep-overview`), the plan or the order. An overtaken brief stays and links to its successor.

Done when: the answer is recorded with date and reason, and the work follows it. Without an answer the status stays `offen`.
