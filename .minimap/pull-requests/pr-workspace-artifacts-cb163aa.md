---
schema_version: 3
id: "pr-workspace-artifacts-cb163aa"
title: "GitHub Artifacts für Pull Requests und Issues lokal abbilden"
stage: "design"
assignees:
  - "Luis85"
claim:
  status: "claimed"
  since: "2027-01-01T11:53:32.340Z"
collaborators: []
blocked_by: []
features:
  - "native-pull-requests"
arbeitsstand: null
branch: "workspace/artifacts"
base: "workspace/Luis85"
worktree: "../workspace/artifacts"
created_at: "2027-01-01T11:53:32.340Z"
updated_at: "2027-01-01T11:53:49.827Z"
github: null
---

# GitHub Artifacts für Pull Requests und Issues lokal abbilden

`pr-workspace-artifacts-cb163aa` · noch nicht auf GitHub · Stufe: design

## Worum es geht

**Was:** Der Entwurf zeigt, wie ein Plan am Ticket und ein Testbericht am Pull Request lokal entstehen. Du kannst später auswählen, welche Fassungen du auf GitHub teilst oder von dort übernimmst.

**Nutzen:** Auf dem Handy siehst du vor der Freigabe, ob die Belege zu den Änderungen passen. Auch ohne Netzwerk bleiben die gespeicherten Fassungen lesbar.

**Outcome:** Wir nehmen an, dass du einen veralteten Testbericht erkennst und den zugehörigen Testfall ohne Suche im Chat findest.

**Vorhaben:** Gebautes abnehmen

## Tickets

Im Entwurf sind die Schritte als Abnahmefälle beschrieben. Umsetzungstickets sind noch offen.

## Von Hand prüfen

- Am Beispiel Nordlicht den Weg vom lokalen Ticket zum veröffentlichten Bericht nachvollziehen.
- Einen geänderten Zielstand, eine parallel bearbeitete Fassung und eine zu große HTML-Datei durchgehen.

## Offen

Der Entwurf ändert die Anwendung noch nicht. Die Vorschau auf GitHub kann sich ändern. Die manuelle Reihenfolge der Issue-Artefakte ist mit den untersuchten REST-Endpunkten nicht abgleichbar.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- [Entwurf zu PR- und Issue-Artefakten](../../.scratch/native-pull-requests/specs/artefakte.md) mit Kompatibilitätsmatrix, Rechteprüfung und acht Abnahmefällen.
- Verweis in der Bereichsübersicht „Pull Requests im Arbeitsstand“.

</details>

## Prüfung

<details>
<summary>Prüfung des Entwurfs</summary>

- Offizielle Anleitungen, CLI-Verhalten und zehn REST-Operationen für PR- und Issue-Artefakte abgeglichen.
- Die Abnahmefälle beschreiben die künftige Funktion. Kein produktiver Austausch mit GitHub in diesem Entwurf.

</details>

## Kommentare
