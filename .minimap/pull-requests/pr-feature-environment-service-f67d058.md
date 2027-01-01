---
schema_version: 3
id: "pr-feature-environment-service-f67d058"
title: "EnvironmentService je Profil für Fenster, Clients und laufende Arbeit einführen"
stage: "in-development"
claim:
  status: "claimed"
  since: "2027-01-01T15:26:23.542Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/environment-service"
base: "feature/plugin-service"
worktree: ".claude/worktrees/feature-environment-service"
created_at: "2027-01-01T15:26:23.542Z"
updated_at: "2027-01-01T15:27:40.535Z"
github:
  number: 34
  url: "https://github.com/Luis85/Minimap-Fork/pull/34"
  node_id: "PR_kwDOWhOD9c8AAAABcG504A"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "stage:in-development"
    - "claimed"
  milestone: null
  head_sha: "0e36e199844c47c8db06ee5daf4f9bfe34d6fed9"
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
    passing: 0
    failing: 0
    pending: 1
    skipped: 0
    failing_names: []
  additions: 62
  deletions: 0
  changed_files: 1
  commits: 1
  comments: 0
  closing_issues: []
  created_at: "2027-01-01T15:26:58Z"
  updated_at: "2027-01-01T15:27:11Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2027-01-01T15:27:40.535Z"
---

# EnvironmentService je Profil für Fenster, Clients und laufende Arbeit einführen

`pr-feature-environment-service-f67d058` · [#34](https://github.com/Luis85/Minimap-Fork/pull/34) · Stufe: in-development

## Worum es geht

**Was:** Der EnvironmentService führt pro Profil alle Öffnungsgründe zusammen. Auf Basis von #33 bleiben Auflöser, SessionService und PluginService für ihre Fachdienste zuständig.

**Nutzen:** Fenster, CLI und Hintergrundarbeit erhalten eine gemeinsame Definition einer offenen Umgebung.

**Outcome:** Widerruf trennt genau einen Client. Die Dienste enden nach dem letzten Halter und bestätigtem Ende laufender Arbeit.

**Vorhaben:** Minimap rund machen

## Tickets

- [architecture/168](https://github.com/Luis85/Minimap-Fork/blob/feature/environment-service/.scratch/architecture/issues/168-environment-service.md) bündelt die Implementierung und ihre Abnahme.
- agenten-zugriff/47 und 54 sowie workflow-board/68, 75 und 77 liefern bestehende Nachweise.
- dateien/95 und 96 behalten ihre Voraussetzungen. sessions/105, erweiterungen/48 und 49, remote-control/369 und prozesse-und-zusammenbau/22 behalten ihre Zuständigkeiten.

## Von Hand prüfen

Zwei Fenster und zwei Clients verwenden denselben Ordner. Ein Client verliert den Zugriff, die letzte Ansicht schließt und eine Aufgabe läuft weiter. Die Abnahme muss für jeden Übergang getrennt zeigen, wer den Ordner sieht und welche Dienste noch leben.

## Bestätigte Entscheidungen

- **E418** Ein EnvironmentService je Profil führt Öffnungen und Sichtbarkeit. Der vorhandene Auflöser verwaltet die Fachdienste.
- **E419** Ausdrückliche Öffnungen ohne Fenster und laufende umgebungsgebundene Arbeit halten die Umgebung offen. Reine Lesezugriffe bleiben kurzlebig.
- **E420** Widerruf entzieht den Zugriff sofort und entfernt nur den Öffnungsgrund dieses Clients. Andere Öffnungen und laufende Arbeit bleiben geschützt.

[ADR 0073](https://github.com/Luis85/Minimap-Fork/blob/feature/environment-service/docs/adr/0073-environmentservice-je-profil.md)

## Offen

Abnahme und CI laufen. Dieser Entwurf bleibt separat von #30. Die fachlichen Arbeiten an Dateiwächtern und Index bleiben in dateien/95 und 96.

## Änderungen

<details>
<summary>Für Reviewer</summary>

[Zielarchitektur](https://github.com/Luis85/Minimap-Fork/blob/feature/environment-service/docs/architecture.md#zielarchitektur) · [Vertrag mit Diagramm, Alternativen und Ticketfolge](https://github.com/Luis85/Minimap-Fork/blob/feature/environment-service/.scratch/architecture/specs/environment-service.md)

[EnvironmentService](https://github.com/Luis85/Minimap-Fork/blob/feature/environment-service/src/main/environment/environment-service.ts) · [Lebensdauertests](https://github.com/Luis85/Minimap-Fork/blob/feature/environment-service/tests/unit/main/environment/environment-service.test.ts) · [CLI mit zwei Clients](https://github.com/Luis85/Minimap-Fork/blob/feature/environment-service/tests/unit/main/app/serve-core.tokens.test.ts)

Nach Ende des letzten Halters prüft der Dienst sofort, ob Arbeit läuft. Bei einer positiven oder unklaren Antwort prüft er nach zwei Sekunden erneut. Eine neue Übernahme bricht die alte Prüfung ab. Reine Lesezugriffe bleiben kurzlebig.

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

#30 enthält den PluginService aus #33. [Korrektur des Umfangs](https://github.com/Luis85/Minimap-Fork/commit/d8f2df0d0aea1548f895574492f360f30b2b4035) hat den dort vorzeitig aufgenommenen EnvironmentService-Entwurf zurückgenommen. Die Architekturentscheidungen und das neue Ticket liegen nur in diesem Draft.
