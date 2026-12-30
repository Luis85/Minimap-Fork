---
schema_version: 3
id: "pr-feature-pr-checks-am-handy-6302945"
title: "Eigene Checks am Handy bedienen"
stage: "in-development"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-30T18:39:43.329Z"
blocked_by: []
arbeitsstand: null
branch: "feature/pr-checks-am-handy"
base: "main"
worktree: ".claude/worktrees/pr-checks-am-handy"
created_at: "2026-12-30T18:39:43.329Z"
updated_at: "2026-12-30T18:39:43.329Z"
github: null
---

# Eigene Checks am Handy bedienen

`pr-feature-pr-checks-am-handy-6302945` · noch nicht auf GitHub · Stufe: in-development

## Worum es geht

**Was:** Eigene Checks eines Pull Requests lassen sich am Handy freigeben, starten und beurteilen.

**Für wen:** Wer einen Pull Request am Handy abnimmt und dort einen eigenen Check angelegt hat. Bisher blieb dieser bei „Wartet auf Freigabe“ stehen, bis ihn jemand am Rechner freigab.

**Nutzen:** Der Weg vom Anlegen bis zum Ergebnis geht ohne Rechner. Der Check läuft in dem Ordner, in dem der Branch liegt, und nur Läufe von dort zählen.

**Outcome:** Annahme: Eigene Checks werden auch dann genutzt, wenn der Mensch nur das Handy dabei hat.

![Gebaute Handyansicht: eigenen Check öffnen, Inhalt prüfen, freigeben, starten und eine Sichtprüfung beurteilen](https://raw.githubusercontent.com/MichaelKayos/Minimap/4645ad86319120dda1687e0e0a32b29d028dde44/alle.png)

Gebaute Handyseite mit Testdaten.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/checks/issues/23-pr-checks-am-handy-bedienen.md`

## Von Hand prüfen

- Am Handy an einem Pull Request einen Befehl anlegen, aufklappen, „Freigeben“ wählen, den Inhalt prüfen, freigeben und starten: Das Ergebnis steht danach unter „Prüfungen“.
- Eine Sichtprüfung starten und beurteilen: „Bestanden“ oder „Durchgefallen“ gilt für diesen Commit.

## Offen

- Eigene Checks starten nicht von selbst, auch nicht bei einem neuen Commit.
- Liegt der Branch in keinem Ordner auf dem Rechner, lassen sie sich nicht starten.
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
