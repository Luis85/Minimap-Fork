---
schema_version: 3
id: "pr-workspace-setup-dea5343"
title: "Projekt einrichten – eigener Arbeitsbereich und geschütztes main"
stage: "design"
assignees:
  - "Luis85"
collaborators: []
features:
  - "setup-onboarding"
claim:
  status: "claimed"
  since: "2027-01-01T10:50:35.012Z"
blocked_by: []
arbeitsstand: null
branch: "workspace/setup"
base: "workspace/Luis85"
worktree: "../workspace/setup"
created_at: "2027-01-01T10:50:35.012Z"
updated_at: "2027-01-01T10:50:35.012Z"
github: null
---

# Projekt einrichten – eigener Arbeitsbereich und geschütztes main

`pr-workspace-setup-dea5343` · noch nicht auf GitHub · Stufe: design

## Worum es geht

**Was:** Ein interaktiver Entwurf zeigt am Beispiel Nordlicht, wie du lokal startest. Der Projektordner bleibt als freigegebener Stand geschützt. Du arbeitest in einem eigenen Ordner daneben.

**Nutzen:** Vor dem Einrichten siehst du, wo sich deine Dateien ändern und wie Vorschläge der Agenten zu dir kommen.

**Outcome:** Wir nehmen an, dass du ohne Git-Kenntnisse den richtigen Arbeitsordner findest und erklären kannst, wer Änderungen freigibt.

**Vorhaben:** Erster öffentlicher Release

## Tickets

`.scratch/setup-onboarding/issues/08-lokaler-arbeitsbereich.md` · im Entwurf

## Von Hand prüfen

- Beim ersten Öffnen die beiden Pfade vergleichen, einen anderen Namen eingeben und lokal einrichten.
- Abbrechen und erneut öffnen. Ohne gültigen Namen muss die Einrichtung gesperrt bleiben.

## Offen

Die Arbeitskopien und Freigaben sind simuliert. Der Entwurf ändert keine Dateien und startet keine Agenten.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Clickdummy mit dem echten Dialograhmen und erfundenen Daten.
- Der bestehende Einrichtungsdialog der App bleibt unverändert.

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
