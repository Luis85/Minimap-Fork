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

**Was:** Skills in Minimap in einer eigenen Editor-Ansicht anlegen und bearbeiten und dabei Dateien, Tools und Workflows referenzieren. Eine Übersicht dient zum Verwalten der eigenen Skills. Zuerst zeigt Minimap aus echten Sessions, wo ein Skill hakt; feste Testaufgaben folgen später.

**Nutzen:** Wer mit Agenten arbeitet, lässt sich Skills nebenbei vom Agenten anlegen, sobald sich eine Aufgabe zum Automatisieren anbietet. Später möchte die Person diese Skills gezielt verfeinern und testen. Dafür gibt es in Minimap heute keinen eigenen Ort.

**Outcome:** Annahme: Vom Agenten angelegte Skills werden über die Zeit nachweislich besser, statt im ersten Entwurf stehen zu bleiben. Man erkennt es an drei Dingen: Der Skill springt zur richtigen Zeit an, der Agent führt alle Schritte richtig aus, und der Weg zum Ergebnis ist nicht unnötig lang oder teuer.

**Vorhaben:** neben der Roadmap

## Tickets

## Von Hand prüfen

## Offen

1. Was heißt „verwalten“ in der ersten Version?
2. Welche Skills gehören dazu: nur die des Projekts oder auch persönliche und mitgelieferte?
3. Was bewirkt eine Referenz auf Datei, Tool oder Workflow in der `SKILL.md`?
4. Darf Minimap fremde Skill-Ordner ändern? ADR 0035 erlaubt bisher nur selbst erzeugte Ordner mit Marker.
5. Wie grenzt sich der Editor von den Workflow-Skills ab, die aus einer veröffentlichten Fassung entstehen?
6. Welche der drei Mängel lassen sich aus Session-Daten erkennen, und bei welchen Anbietern? (Recherche)

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Idee `.minimap/ideas/pr-idea-skill-editor-5a29ad0.md`
- **D1 Testen in zwei Stufen:** Echte Sessions zeigen, was hakt. Später wird aus einem solchen Fall eine feste Testaufgabe. Grund: Skills werden aus der laufenden Arbeit heraus verbessert. Folge: Die erste Version enthält nur die Auswertung echter Sessions, keine Testaufgaben.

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
