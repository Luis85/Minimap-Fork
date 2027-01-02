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
updated_at: "2027-01-02T13:12:45.819Z"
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
  head_sha: "ad60bbc62cccd931949bf76a0a863b2cedef582d"
  head_repository: "Luis85/Minimap-Fork"
  cross_repository: false
  maintainer_can_modify: false
  mergeable: "mergeable"
  merge_state: "clean"
  auto_merge: false
  review_decision: null
  review_requests: []
  reviews: []
  checks:
    passing: 12
    failing: 0
    pending: 0
    skipped: 11
    failing_names: []
  additions: 1156
  deletions: 58
  changed_files: 42
  commits: 7
  comments: 0
  closing_issues: []
  created_at: "2027-01-02T11:46:09Z"
  updated_at: "2027-01-02T13:12:35Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2027-01-02T13:12:45.819Z"
features:
  - "remote-control"
tickets:
  - ".scratch/remote-control/issues/569-roadmap-im-backlog-zeigen.md"
---

# Die Roadmap im Backlog am Handy lesen (remote-control/569)

`pr-workspace-roadmap-569-c5a7dcc` · [#71](https://github.com/Luis85/Minimap-Fork/pull/71) · Stufe: in-development

## Worum es geht

**Was:** Unter **Backlog → Ansicht → Roadmap** steht oben das nächste Release. Darunter folgen die Vorhaben in der Reihenfolge des Projekts. Die Liste hebt Vorschläge und Wartegründe hervor. „Nicht geplant“ ist zunächst eingeklappt.

**Nutzen:** Auf dem Handy sehe ich sofort, welche Freigabe fehlt und wie viele Tickets zur Abnahme anstehen. Ein Tipp zeigt mir Ziel, Entscheidung mit Datum und Person sowie den Ticketstand je Spalte.

**Outcome:** Ich kann den Stand auf einem gekoppelten Handy prüfen, auch wenn mein Projekt nur als lokaler Ordner vorliegt. Dafür brauche ich weder Git noch GitHub und keine zusätzlichen Steuerungsrechte.

**Vorhaben:** Mehrere Factories vom Handy steuern

![Nordlicht bei 320 Pixel Breite. Das Release wartet auf die Freigabe der Testversion. Projekte anheften ist ein Vorschlag.](https://raw.githubusercontent.com/Luis85/Minimap-Fork/67ef77a07eee82e1d1e5764ecd9fe3913729b951/roadmap-320.png)

[Sechs Ansichten aus dem Beispielprojekt Nordlicht](https://github.com/Luis85/Minimap-Fork/pull/71/artifacts/1) · mit Release-Details und Hinweisen bei fehlenden Dateien

## Tickets

- [Remote Control 569 · Die Roadmap im Backlog zeigen](https://github.com/Luis85/Minimap-Fork/blob/workspace/roadmap-569/.scratch/remote-control/issues/569-roadmap-im-backlog-zeigen.md) · gebaut, zur Nachprüfung

## Von Hand prüfen

- Auf einem physischen Handy im Backlog die Roadmap öffnen. Sind Vorschlag und Wartegrund auf Anhieb zu erkennen?
- Ein Vorhaben mit langem Text öffnen. Bleibt die Entscheidung gut lesbar, und findet man nach dem Schließen zur Zeile zurück?

## Offen

- Dieser Entwurf baut auf #66 auf. Ticket 569 stammt aus #43. Die Entscheidung für die ruhige Ansicht ist hier im Ticket festgehalten.
- Die Roadmap liest beim Öffnen und bei „Roadmap neu laden“. Ordnen und Freigeben bleiben spätere Schritte.
- Im bestehenden PR-Fortschritt kann „Zurück“ beim Nachladen die Leseposition verlieren. Das ließ sich auch auf der Basis von #66 beobachten. Der gemeinsame Nachtest beider Handyabläufe bestand.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Der Rechner liest die Roadmap des gewählten Projekts über `roadmap.read`. Beim Projektwechsel verwirft die Handyseite die vorherige Anfrage.
- `Release` und `Wartet auf` stehen als eigene Felder am Vorhaben für 0.1.0. Nur der Releaseplan bestimmt dessen Umfang.
- Bei offenen Releases zählen die Spalten dieselben Tickets wie der Fortschrittsbalken. Die Abnahme umfasst alle Prüfspalten. Abgesagte und veröffentlichte Releases werden bei der Auswahl übersprungen.
- Bei einem fehlenden Plan nennt die Karte den Grund. Bei einer Teilzählung entfällt der Balken. Für Vorhaben ohne Release zeigen die Details den Bestand einschließlich älterer Tickets.

</details>

## Prüfung

<details>
<summary>Prüfungen zum Code in ad60bbc62c</summary>

- [x] [Entwurf grün](https://github.com/Luis85/Minimap-Fork/actions/runs/53296592272) · inklusive aller 343 ausgewählten Linux-E2E-Fälle
- [x] 146 gezielte Tests in 14 Dateien, darunter die Geräteverbindung, Projektwechsel, alle Ansichten und der Abgleich mit der CLI
- [x] `npm run check:push`, `npm run quality:static` und `npm run quality:change` gegen die Basis von #66 · keine neuen Befunde, lokale Qualitätsmessung ohne Coverage
- `npm run check:fast` · 28.852 betroffene Tests bestanden, sieben Zeitüberschreitungen in der separaten Dokumentprüfung in den Nachtests geklärt
- `node tests/e2e/run.mjs --affected` · lokal 338 von 343 im ersten Lauf, alle fünf weiteren Fälle in Wiederholungen bestanden. Der Scrollfehler bleibt sporadisch.
- [ ] `CI grün` und vollständige Freigabe nach `DEFINITION_OF_DONE.md` · ausstehend bis zum Wechsel aus dem Entwurf

</details>

<!-- minimap-pr: pr-workspace-roadmap-569-c5a7dcc -->

## Kommentare
