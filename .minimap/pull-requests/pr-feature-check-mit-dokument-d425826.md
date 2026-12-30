---
schema_version: 3
id: "pr-feature-check-mit-dokument-d425826"
title: "Check mit einem Markdown-Dokument"
stage: "in-development"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-30T19:12:04.324Z"
blocked_by: []
arbeitsstand: null
branch: "feature/check-mit-dokument"
base: "main"
worktree: ".claude/worktrees/check-mit-dokument"
created_at: "2026-12-30T19:12:04.324Z"
updated_at: "2026-12-30T19:12:04.324Z"
github: null
---

# Check mit einem Markdown-Dokument

`pr-feature-check-mit-dokument-d425826` · noch nicht auf GitHub · Stufe: in-development

## Worum es geht

**Was:** Ein Check kann auf ein Markdown-Dokument im Projekt verweisen, etwa die Definition of Done. Der Mensch liest es am Pull Request und akzeptiert es am Ende oder lehnt es ab.

**Für wen:** Wer Pull Requests am Handy abnimmt und dafür eine feste Liste durchgeht. Bisher ging das nur mit einer Sichtprüfung, deren ganzer Text in der Checkdatei stand.

**Nutzen:** Lesen und Entscheiden brauchen keine Freigabe und keinen eigenen Start. Das Urteil gilt für genau den gezeigten Commit; jeder neue verlangt ein neues. Agenten können es nicht geben.

**Outcome:** Annahme: Die Definition of Done wird vor dem Merge wirklich gelesen, weil sie dort steht, wo entschieden wird.

![Gebaute Handyansicht: Definition of Done in den Prüfungen, aufgeklappt, als Dokument zum Lesen und am Ende mit Ablehnen und Akzeptieren](https://raw.githubusercontent.com/MichaelKayos/Minimap/34cffbd585140520759a031d9a5f9f649f461f40/alle.png)

Gebaute Handyseite mit Testdaten.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/checks/issues/24-check-mit-dokument.md`

## Von Hand prüfen

- `.minimap/checks/fertig.yaml` mit `document: DEFINITION_OF_DONE.md` und `required: true` in den Ziel-Branch bringen: An jedem Pull Request steht dann „Wartet auf dich“.
- Am Handy „Lesen“ wählen und am Ende akzeptieren: Der Check ist akzeptiert, nach einem neuen Commit wartet er wieder.

## Offen

- Entscheiden geht nur am Handy, nicht im Fenster am Rechner.
- Ein Dokument kann nicht in einer Gruppe mit festen Checks stehen.
- Der Commit muss auf dem Rechner vorliegen; über 200.000 Zeichen wird nichts angezeigt.
- Der Ablauf ist mit Testdaten und Unit-Tests geprüft, aber noch an keinem echten Pull Request gesehen.

## Änderungen

<details>
<summary>Für Reviewer</summary>

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [ ] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

## Kommentare
