---
schema_version: 2
id: "pr-codex-studio-ecs-projektkarte-140d1ea"
title: "Studio aus der Projektkarte erkunden · ECS-Clickdummy, Review und 48 Umsetzungstickets"
stage: "design"
owner: null
claim:
  status: "open"
  since: null
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "codex/studio-ecs-projektkarte"
base: "claude/projekt-minimap-b96b56"
worktree: null
created_at: "2026-12-21T07:36:20Z"
updated_at: "2026-12-21T08:04:57.814Z"
github:
  number: 292
  url: "https://github.com/MichaelKayos/Minimap/pull/292"
  node_id: "PR_kwDOWAAyNc8AAAABYn2png"
  state: "open"
  draft: true
  author: "Luis85"
  assignees: []
  labels:
    - "stage:design"
  milestone: null
  head_sha: "0749a0e1e6a94c20dd7acf58abff6177aa2c44f8"
  head_repository: "MichaelKayos/Minimap"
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
    failing: 0
    pending: 6
    skipped: 3
    failing_names: []
  additions: 12211
  deletions: 21
  changed_files: 84
  commits: 3
  comments: 0
  closing_issues: []
  created_at: "2026-12-21T07:36:20Z"
  updated_at: "2026-12-21T08:04:55Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-21T08:04:57.814Z"
---

# Studio aus der Projektkarte erkunden · ECS-Clickdummy, Review und 48 Umsetzungstickets

`pr-codex-studio-ecs-projektkarte-140d1ea` · [#292](https://github.com/MichaelKayos/Minimap/pull/292) · Stufe: design

## Ziel

Das Studio führt von einer Produktidee über Objekte und Abläufe zu einem prüfbaren Auftrag. Das Entity Component System liegt unter der Oberfläche. Technische Kennungen, Laufzeiten, Watcher und die simulierten Schnittstellen bleiben über „Technik“ erreichbar.

Dieser Entwurf baut auf #268 (2058a44da) auf. Der Zielbranch ist deshalb der Projektkarten-Branch. Vor dem Merge von #268 bitte die Reihenfolge der beiden PRs beachten. Keine Änderung am ausgelieferten Produkt.

## Rundgang

`npm run clickdummy:build -- projektkarte/projektkarte` erzeugt `.scratch/projektkarte/prototype/projektkarte/dist/clickdummy.html`. Die HTML-Datei lokal öffnen.

1. „Idee entwickeln“ und einen Ablauf aus einem Vorschlag übernehmen. „Simulieren“ läuft bis zur nächsten Bestätigung.
2. Unter „Objekte“ eine Anfrage mit Absender, Frist und Status anlegen. Den erzeugten Index, die Formulare und die Details für Eigenschaften und Aktionen prüfen.
3. Unter „Übergabe“ Erfolg, Fehlerfall und Grenzen beschreiben. Offene Fragen verhindern die Bestätigung. Den geprüften Auftrag als JSON exportieren.
4. Über „Workflows“ die zehn Bereiche mit 56 Ticketbezügen erkunden. Das eigenständige BPMN-Beispiel aus #276 ist als solches gekennzeichnet.
5. Über „Design-Studio“ die Regel für Markierungen kopieren. Der Mindestabstand 32 ändert bei 95 und 64 Punkten das Ergebnis nur in der Kopie.

## Umfang und Grenzen

- 48 neue, offene Umsetzungstickets mit 144 Kriterien und Prüfplänen unter `.scratch/studio-ecs/`. 40 sind `ready-for-agent`, sechs `needs-info`, zwei `ready-for-human`. Die Warteschlange gibt im geprüften Stand zunächst nur 01 frei. Die lokale Konfliktprüfung liegt bei 04 und 24. Ticket 26 wartet auf den Teamdienst, 29 auf die produktive Abnahme aus dem Studio-Methoden-Bereich. Der Marktplatz hat eine eigene Entscheidungsaufgabe.
- Die Projektdaten, Agentenvorschläge, Ereignisse und Schnittstellen sind lokal simuliert. Die Bestandsaufnahme findet statische Hinweise in vier Git-Ständen. Die Inventardaten sind keine Liste aktiver Prozesse.
- Die Eintragsformulare verwenden Textfelder. Die strukturierten Aufträge sind ein Formatvorschlag. Die App startet daraus keinen Orchestrator.
- Anschlüsse an #115, #125, #163, #276, #280 und #288 sind dokumentiert.

## Prüfung

- Zwei unabhängige Impeccable-Assessments, Verbesserung und Feinschliff. Die heuristische Erstbewertung lag bei 24/40. Bei 700 Pixeln Breite liegt der erste Workflow-Eintrag 242 Pixel höher. Der Browserdetektor meldete in der Lastansicht nach der Korrektur bei 700 und 1280 Pixeln keine Treffer mehr.
- Statischer Build und gezielte Vue-Typprüfung des Clickdummys bestanden.
- Chromium mit 700, 1030 und 1280 Pixeln Breite. Durchgeklickt wurden alle 56 Workflow-Tickets, Regelkopie, Eintragsverwaltung, Vorschau ohne Schreibwirkung und Übergabe mit erneuter Prüfung.
- Nummern, Prüfpläne und Abhängigkeiten geprüft. Kein produktiver Agentenlauf, kein Screenreader-Test und kein vollständiger Repository-Check.

[Review mit Bildern](https://github.com/MichaelKayos/Minimap/blob/0749a0e1e6a94c20dd7acf58abff6177aa2c44f8/.scratch/studio-ecs/research/review.md) · [Umsetzungstickets](https://github.com/MichaelKayos/Minimap/blob/0749a0e1e6a94c20dd7acf58abff6177aa2c44f8/.scratch/studio-ecs/spec.md) · [Prüfwege](https://github.com/MichaelKayos/Minimap/blob/0749a0e1e6a94c20dd7acf58abff6177aa2c44f8/.scratch/projektkarte/prototype/projektkarte/README.md) · [Prüfbericht und Freigaben](https://github.com/MichaelKayos/Minimap/blob/0749a0e1e6a94c20dd7acf58abff6177aa2c44f8/.scratch/studio-ecs/specs/autopilot.md)

## Kommentare
