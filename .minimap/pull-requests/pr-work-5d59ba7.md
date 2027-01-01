---
schema_version: 3
id: "pr-work-5d59ba7"
title: "Inspector für Systemqualität und Agentenbetrieb"
stage: "in-development"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2027-01-01T16:06:21.239Z"
blocked_by: []
arbeitsstand: null
branch: "work"
base: "main"
worktree: "."
created_at: "2027-01-01T16:06:21.239Z"
updated_at: "2027-01-01T16:06:21.239Z"
github: null
---

# Inspector für Systemqualität und Agentenbetrieb

`pr-work-5d59ba7` · noch nicht auf GitHub · Stufe: in-development

## Worum es geht

**Was:** Offline-Inspector für Typen, Tests, Architektur, CI und Agentenbetrieb.

**Nutzen:** Prüfaufträge mit Belegen priorisieren und als Stakeholder-Briefing teilen.

**Outcome:** Ein reproduzierbarer Bericht pro Stand mit Quellen, Grenzwerten und Verlauf.

**Vorhaben:** Zustellungsstände direkt aus Minimap ergänzen.

## Tickets

## Von Hand prüfen

`npm run inspector:briefing:refresh` ausführen und die erzeugte HTML-Datei öffnen. Unter Berichte die Prioritäten filtern und die Prüfaufträge exportieren.

[Anleitung](../../scripts/type-model/README.md) · [Dashboard](../../docs/inspector/home.png) · [Prioritäten](../../docs/inspector/priority.png) · [Briefing](../../docs/inspector/briefing.png)

## Offen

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
