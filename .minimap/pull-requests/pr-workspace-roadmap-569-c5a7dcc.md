---
schema_version: 3
id: "pr-workspace-roadmap-569-c5a7dcc"
title: "Die Roadmap im Backlog am Handy lesen (remote-control/569)"
stage: "in-development"
claim:
  status: "claimed"
  since: "2027-01-02T09:52:51.850Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "workspace/roadmap-569"
base: "ticket/remote-control-570"
worktree: null
created_at: "2027-01-02T09:52:51.850Z"
updated_at: "2027-01-02T12:01:10.967Z"
github:
  number: 71
  url: "https://github.com/Luis85/Minimap-Fork/pull/71"
  node_id: "PR_kwDOWhOD9c8AAAABcTSylA"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "stage:in-development"
    - "claimed"
  milestone: null
  head_sha: "dd82bc364832791d11f52bf3cbbe118c3ebbd520"
  head_repository: "Luis85/Minimap-Fork"
  cross_repository: false
  maintainer_can_modify: false
  mergeable: "mergeable"
  merge_state: "unstable"
  auto_merge: false
  review_decision: null
  review_requests: []
  reviews: []
  checks:
    passing: 2
    failing: 2
    pending: 0
    skipped: 11
    failing_names:
      - "Schnellprüfung / Format, oxlint, fallow und Typprüfung"
      - "Entwurf grün"
  additions: 1104
  deletions: 58
  changed_files: 42
  commits: 5
  comments: 0
  closing_issues: []
  created_at: "2027-01-02T11:46:09Z"
  updated_at: "2027-01-02T12:01:00Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2027-01-02T12:01:10.967Z"
features:
  - "remote-control"
tickets:
  - ".scratch/remote-control/issues/569-roadmap-im-backlog-zeigen.md"
---

# Die Roadmap im Backlog am Handy lesen (remote-control/569)

`pr-workspace-roadmap-569-c5a7dcc` · [#71](https://github.com/Luis85/Minimap-Fork/pull/71) · Stufe: in-development

## Worum es geht

[Die Handyansicht in sechs Bildern ansehen](https://github.com/Luis85/Minimap-Fork/pull/71/artifacts/1) · Beispielprojekt Nordlicht, 320 und 390 Pixel breit.

**Was:** Unter **Backlog → Ansicht → Roadmap** zeigt das Handy, welche Freigabe für das nächste Release noch fehlt und wie viele Tickets zur Abnahme bereitliegen.

**Nutzen:** Die Liste hebt Vorschläge und Wartegründe hervor. Ein Tipp zeigt das Ziel, die Entscheidung mit Datum und Person sowie den Ticketstand. „Nicht geplant“ ist zunächst eingeklappt.

**Outcome:** Wer ein Handy nur zum Lesen koppelt, kann den nächsten Schritt direkt aus den lokalen Projektdateien ablesen. Das funktioniert auch ohne Git und GitHub.

**Vorhaben:** Mehrere Factories vom Handy steuern

## Tickets

- `.scratch/remote-control/issues/569-roadmap-im-backlog-zeigen.md` · gebaut, Nachweise in Prüfung

## Von Hand prüfen

- Auf dem eigenen Handy prüfen, ob Wartegrund und Vorschlag schnell zu finden sind. Im Detailblatt die Lesbarkeit längerer Vorhaben beurteilen.

## Offen

- Dieser Entwurf baut auf #66 auf. Ticket 569 stammt aus #43. Dort ist die inzwischen getroffene Layoutentscheidung noch offen.
- Die Ansicht liest den Stand beim Öffnen und bei „Roadmap neu laden“. Ordnen und Freigeben gehören in spätere Schritte.
- Der Test läuft unter Linux in einer zweiten Electron-Instanz mit Beispieldaten. Ein physisches Handy steht noch aus.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Die vorhandene Operation `roadmap.read` liefert die Daten über das Gerätetor. Der Lesezugriff verwendet die Kennung des gewählten Projekts. Beim Projektwechsel wird eine laufende Anfrage abgebrochen.
- `Release` und `Wartet auf` stehen als eigene Felder am Vorhaben für 0.1.0. Nur der Releaseplan bestimmt den Umfang.
- Die obere Karte überspringt veröffentlichte und abgesagte Releases. Bei offenen Releases zählen die Spalten dieselben Tickets wie der Fortschrittsbalken. Die Abnahme umfasst alle Prüfspalten. Archivierte offene Tickets fallen heraus.
- Bei Vorhaben ohne Release zeigen die Details den Bestand einschließlich älterer Tickets. Ein fehlender Releaseplan bleibt sichtbar.

</details>

## Prüfung

- 146 gezielte Tests, `check:push` und der gekoppelte Lesedurchlauf mit Nordlicht bei 320 und 390 Pixel Breite bestanden.
- 28.852 betroffene Unit-Tests bestanden. Sechs von sieben Zeitüberschreitungen bei Tests, die Projektdateien mitlesen, sind in der Wiederholung grün. Die Wartezeit eines Pflichtchecks und die Lastprobe mit 20 Kacheln werden separat geprüft.
- Die [erste Schnellprüfung](https://github.com/Luis85/Minimap-Fork/actions/runs/53292854783/job/165042889675) hat einen fehlenden Rückgabewert in `RoadmapView.vue` gefunden. Die Vue-Regel wurde lokal reproduziert und besteht nach der Korrektur.

<details>
<summary>Checks auf dem letzten Commit</summary>

- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [x] `npm run quality:change -- --base origin/ticket/remote-control-570` · keine neuen Befunde, ohne lokale Coverage
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

<!-- minimap-pr: pr-workspace-roadmap-569-c5a7dcc -->

## Kommentare
