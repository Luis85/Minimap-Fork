---
schema_version: 3
id: "pr-idea-skill-editor-5a29ad0"
title: "Skill-Editor und Skill-Verwaltung"
stage: "ideation"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-25T09:50:26.958Z"
blocked_by: []
arbeitsstand: "46a1127d-7c2b-48d2-8353-ce3aba02bfd0"
branch: "idea/skill-editor"
base: "main"
worktree: ".claude/worktrees/idea-skill-editor"
created_at: "2026-12-25T09:50:26.958Z"
updated_at: "2026-12-25T09:50:26.958Z"
github: null
---

# Skill-Editor und Skill-Verwaltung

`pr-idea-skill-editor-5a29ad0` · noch nicht auf GitHub · Stufe: ideation

## Worum es geht

**Was:** Skills in Minimap in einer eigenen Editor-Ansicht anlegen und bearbeiten und dabei Dateien, Tools und Workflows referenzieren. Eine Übersicht dient zum Verwalten der eigenen Skills.

**Nutzen:** Noch offen: für wen und welches Problem heute besteht.

**Outcome:** Noch offen: woran man die Verbesserung erkennt.

**Vorhaben:** neben der Roadmap

## Tickets

## Von Hand prüfen

## Offen

1. Wer will gerade was mit einem Skill erreichen, und woran hakt es heute?
2. Was heißt „verwalten“ in der ersten Version?
3. Welche Skills gehören dazu: nur die des Projekts oder auch persönliche und mitgelieferte?
4. Was bewirkt eine Referenz auf Datei, Tool oder Workflow in der `SKILL.md`?
5. Darf Minimap fremde Skill-Ordner ändern? ADR 0035 erlaubt bisher nur selbst erzeugte Ordner mit Marker.
6. Wie grenzt sich der Editor von den Workflow-Skills ab, die aus einer veröffentlichten Fassung entstehen?

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Idee `.minimap/ideas/pr-idea-skill-editor-5a29ad0.md`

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
