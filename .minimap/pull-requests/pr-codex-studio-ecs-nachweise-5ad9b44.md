---
schema_version: 3
id: "pr-codex-studio-ecs-nachweise-5ad9b44"
title: "Studio – Regeländerungen prüfen, Laufrechte und Plugin-Aktivitäten nachvollziehen"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-22T10:51:13.386Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "codex/studio-ecs-nachweise"
base: "main"
worktree: null
created_at: "2026-12-22T10:51:13.386Z"
updated_at: "2026-12-22T16:01:11.915Z"
github:
  number: 317
  url: "https://github.com/MichaelKayos/Minimap/pull/317"
  node_id: "PR_kwDOWAAyNc8AAAABZBJVLA"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "62375eb213318c3fdde941960d40c3467939926e"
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
    passing: 20
    failing: 1
    pending: 1
    skipped: 12
    failing_names:
      - "ESLint (Linux)"
  additions: 1920
  deletions: 251
  changed_files: 98
  commits: 15
  comments: 0
  closing_issues: []
  created_at: "2026-12-22T10:51:41Z"
  updated_at: "2026-12-22T16:01:08Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-22T16:01:11.915Z"
---

# Studio – Regeländerungen prüfen, Laufrechte und Plugin-Aktivitäten nachvollziehen

`pr-codex-studio-ecs-nachweise-5ad9b44` · [#317](https://github.com/MichaelKayos/Minimap/pull/317) · Stufe: in-development

## Worum es geht

Bei einer geänderten Regel lässt sich eine gespeicherte Probe mit der gewählten Abstandskopie vergleichen. Für echte Workflows zeigt der Monitor vor einem Eingriff, welche Nutzererweiterung eine Freigabe für diesen Lauf braucht. Eine reine Anzeige kann keine Antwort einspeisen. Im Studio lassen sich außerdem aktive und beendete Registrierungen untersuchen und die Quellen der Regel mit einer gespeicherten Fassung vergleichen.

## Tickets

Diese fünf Aufträge stehen in der Prüfspalte. Die persönliche Abnahme bleibt offen.

- `.scratch/testarchitektur/issues/95-gemeinsamer-vertrag.md` · Hostwechsel, Journal und Ereignisreihenfolge
- `.scratch/erweiterungen/issues/51-lesende-projektion.md` · Lesesicht, Freigabe je Lauf und Entzug
- `.scratch/studio-ecs/issues/05-ereignisse.md` · Ticketereignisse am vorhandenen Auslöser
- `.scratch/studio-ecs/issues/66-spurvergleich.md` · gespeicherte Entscheidung mit aktuellen Parametern prüfen
- `.scratch/studio-ecs/issues/07-watcher.md` · Dateiwächter und Abos je Umgebung

Teilarbeiten zu `studio-ecs/28`, `studio-ecs/59` und `systemmonitor/07` bleiben offen.

## Änderungen

- [Aktivitätsbilanz](https://github.com/MichaelKayos/Minimap/blob/codex/studio-ecs-nachweise/.scratch/studio-ecs/research/registrierungen-317.md) mit Abmeldung, Filter und Besitzer. [Inbox und Canvas](https://github.com/MichaelKayos/Minimap/blob/codex/studio-ecs-nachweise/docs/howto/plugin-aktivitaet.md) nutzen denselben Host-Zugang. Pro weiterer Quelle braucht es keine Änderung am zentralen Ereigniskatalog oder an der Ansicht.
- Die Revision des Produktmodells enthält auf Wunsch den Vergleichsstand von Regel, Test und Ticket 19. Wiederholtes Prüfen ersetzt ihn nicht.
- [Architekturleitfaden](https://github.com/MichaelKayos/Minimap/blob/codex/studio-ecs-nachweise/docs/howto/architektur-pruefen.md) und `foundation-review` prüfen die zweite Verwendung, die Rechte am Ausführungspunkt und die Gültigkeit von Nachweisen.

- Der Host wartet auf die erste Registrierung. Er prüft die Freigabe vor dem Versand und verwirft veraltete Antworten. Im Workflow-Monitor erscheint der Wartegrund. Alte Manifeste behalten ihre Pflichtprüfung.
- Projektkarte und Auslöser prüfen Ticketereignisse am selben Katalog. Eine abgelaufene Journalposition fordert eine Aktualisierung des Boards an. Überlappende Seiten erzeugen keine doppelten Aufträge.
- [Implementierungsplan](https://github.com/MichaelKayos/Minimap/blob/codex/studio-ecs-nachweise/.scratch/studio-ecs/specs/autopilot.md) und [Prüfmatrix mit Migrationsweg](https://github.com/MichaelKayos/Minimap/blob/codex/studio-ecs-nachweise/.scratch/studio-ecs/research/ereignisse-317.md).

## Prüfung

- [Prüfung der Aktivitätsbilanz](https://github.com/MichaelKayos/Minimap/actions/runs/51077573016) bestanden. Beim lokalen Gesamtcheck liefen zwei Dateien in Zeitlimits. Beide bestanden im seriellen Nachlauf mit 23 Tests. Das Änderungsaudit blieb ohne neuen Befund.
- Plugin-Zugang und Quellvergleich · 4.570 Tests im lokalen Schnelllauf, beide Electron-Journeys unter Windows bestanden. [Aktuelle PR-Prüfungen](https://github.com/MichaelKayos/Minimap/pull/317/checks).

- [CI für 279cb9b01](https://github.com/MichaelKayos/Minimap/actions/runs/51055269095) bestanden. 28.384 Tests bestanden, 38 übersprungen. Der erste Lauf scheiterte am unveränderten Token-Test. Dessen Datei bestand lokal und der CI-Nachlauf war grün.
- 14 Architekturvergleiche und der separate Git-Grenztest bestanden. Alle 220 Fälle der betroffenen Electron-Stufe bestanden unter Windows in zwei Teilen vor dem letzten Refactoring. Die drei Linux-Electron-Jobs liefen auf 279cb9b01.
- Auf 279cb9b01 war `npm run check` unter Windows erfolgreich (28.355 bestanden, 60 übersprungen). `npm run quality:change -- --base origin/main` ohne neuen Befund. Alle 14 Architekturvergleiche auf 279cb9b01 bestanden.

## Von Hand prüfen

1. Im Studio unter Produktmodell → Regeln bei 95 und 64 Punkten mit Schlüssel und Mindestabstand 32 eine Spur festhalten. Abstand auf 30 setzen und die gespeicherten Eingaben prüfen. Die gespeicherte Entscheidung bleibt mehrdeutig, die gewählte Regel ordnet zu.
2. In einem Prüfprofil mit ausführbarer Laufwache einen Workflow starten. Im Monitor die Warteposition prüfen und die Laufwache für diesen Lauf freigeben. Ein neuer Lauf braucht erneut die Zustimmung.
3. Projektkarte öffnen, dann im Studio unter Laufzeiten die abgemeldeten Ereignisabos prüfen. Nach Öffnen einer Canvas zeigt die Gruppe „Regelmäßige Abfragen“ die Quelle `canvas.document`.
4. In einem Minimap-Projekt die Quellen prüfen, den Vergleichsstand vormerken und das Modell speichern. Nach einer Änderung der Regel die Ansicht neu öffnen und zweimal prüfen. Die Aufforderung zum erneuten Test bleibt erhalten.

## Offen

Der Plugin-Zugang gilt für Kern-Erweiterungen. Die Quellenprüfung liest drei bekannte Dateien auf Anforderung. Sie bestätigt keinen erfolgreichen Testlauf. Ein gleiches Ergebnis für eine Probe belegt keine allgemeine Gleichwertigkeit. Die dauerhafte Gültigkeitsprüfung aus 59 bleibt offen. Die Freigabe gilt nur im aktuellen Host für dieselbe Instanz, Umgebung, Ebene und Laufkennung. Ein aktiver betrieblicher Auslöser kann gültige verpasste Ereignisse nachholen. Die Studio-Wiedergabe bleibt rein lesend.

<!-- minimap-pr: pr-codex-studio-ecs-nachweise-5ad9b44 -->

## Kommentare
