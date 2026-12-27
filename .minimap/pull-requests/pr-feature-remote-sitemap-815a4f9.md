---
schema_version: 3
id: "pr-feature-remote-sitemap-815a4f9"
title: "Remote Control - Sitemap und User Flows"
stage: "ideation"
claim:
  status: "claimed"
  since: "2026-12-26T11:49:57.083Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/remote-sitemap"
base: "feature/inbox-git"
worktree: ".claude/worktrees/feature-remote-sitemap"
created_at: "2026-12-26T11:49:57.083Z"
updated_at: "2026-12-26T11:50:54.809Z"
github:
  number: 386
  url: "https://github.com/MichaelKayos/Minimap/pull/386"
  node_id: "PR_kwDOWAAyNc8AAAABaWKxQA"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:ideation"
  milestone: null
  head_sha: "242afbf0569572d83f8be38bc7fdf9415894d33c"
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
    passing: 0
    failing: 0
    pending: 1
    skipped: 0
    failing_names: []
  additions: 63
  deletions: 0
  changed_files: 1
  commits: 1
  comments: 0
  closing_issues: []
  created_at: "2026-12-26T11:50:43Z"
  updated_at: "2026-12-26T11:50:45Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-26T11:50:54.809Z"
---

# Remote Control - Sitemap und User Flows

`pr-feature-remote-sitemap-815a4f9` · [#386](https://github.com/MichaelKayos/Minimap/pull/386) · Stufe: ideation

## Worum es geht

**Was:** In diesem Draft entsteht später ein gemeinsames Zielbild für Remote Control. Die Sitemap soll zeigen, welche Ansichten es gibt und wie sie zusammenhängen. Die User Flows sollen zeigen, wie jemand am Handy eine Aufgabe vom Einstieg bis zum Ergebnis erledigt.

**Nutzen:** Wer eine neue Funktion entwirft, kann ihren Platz in der Navigation und die Übergänge zu anderen Funktionen am selben Bild prüfen.

**Outcome:** Annahme – anhand des Zielbilds lässt sich für jeden zentralen Ablauf erklären, wo er beginnt, welche Entscheidungen anstehen, wo er endet und wie man zur vorherigen Arbeit zurückkehrt.

**Vorhaben:** Von unterwegs weiterarbeiten

## UI-Bibliothek

Remote Control verwendet **Nuxt UI** (`@nuxt/ui`). Die Entscheidung gilt für den mobilen Client und den Clickdummy des Zielbilds. Die [Vue-Integration für Vite](https://ui.nuxt.com/docs/getting-started/installation/vue) passt zum separaten Build der Handyseite. Die Desktop-Bibliothek und die Plugin-API bleiben unverändert.

## Akzeptanzkriterien

Für die Abnahme müssen alle sechs Ergebnisse im PR verlinkt und gemeinsam am mobilen Zielbild prüfbar sein.

- [ ] **A1 · User-Flows mit beschriebenen Use-Cases.** Jeder visualisierte Ablauf verweist auf seinen Use-Case. Dieser beschreibt handelnde Person, Ziel, Auslöser, Voraussetzungen, Schritte, Entscheidungen, Alternativen, Fehlerfälle und Ergebnis. Einstieg, Rückweg und Wiedereinstieg sind im Ablauf erkennbar.
- [ ] **A2 · Clickdummy.** Der mobile Clickdummy verwendet echte Nuxt-UI-Komponenten. Die beschriebenen zentralen Abläufe lassen sich am Handy vom Einstieg bis zum Ergebnis durchspielen. Vorwärts- und Rücknavigation, relevante Leer- und Fehlerzustände sowie der Wiedereinstieg nach einer Unterbrechung sind erreichbar. Der Einstieg zum Ausprobieren ist verlinkt.
- [ ] **A3 · Sitemap-Visualisierung.** Eine lesbare Übersicht zeigt alle Ansichten des Zielbilds, ihre Hierarchie, Einstiegspunkte und Querverbindungen. Bestehende und geplante Ansichten sind gekennzeichnet. Erforderliche Schritte am Rechner sind erkennbar.
- [ ] **A4 · Informationsarchitektur.** Die Dokumentation erklärt, wie Inhalte und Aktionen gruppiert, benannt und einander zugeordnet sind. Sie beschreibt insbesondere den Wechsel zwischen Projekten sowie die Beziehungen zwischen Chats, PRs, Epics, Features und Tickets. Für jede Ansicht ist klar, welche Informationen dort zu finden sind.
- [ ] **A5 · Styleguide.** Der Styleguide ordnet die Gestaltungswerte von Remote Control dem Theme von Nuxt UI zu. Farben, Typografie, Abstände, Symbole, Sprache und Statusdarstellung sind mit Anwendungsbeispielen dokumentiert. Die Beispiele zeigen lesbare Kontraste, bedienbare Touch-Ziele und Statusangaben, die auch ohne Farbe verständlich sind.
- [ ] **A6 · Design-System.** Für jeden Baustein ist ersichtlich, welche Nuxt-UI-Komponenten er nutzt und welche projektspezifischen Ergänzungen er benötigt. Wiederverwendbare Gestaltungswerte und Komponenten sind mit Varianten, Zuständen, Verhalten und Einsatzregeln beschrieben. Beispiele aus dem Clickdummy zeigen, wie Navigation, Listen, Eingaben, Aktionen und Hinweise diese Bausteine verwenden.

**Basis im Umsetzungsstack:** #388 (feature/inbox-git).

## Tickets

Noch keine. Der Draft reserviert den gemeinsamen Entwurfsraum.

## Von Hand prüfen

Sobald das Zielbild vorliegt, einen Weg vom Koppeln über die Projektwahl und den Chat bis zum Folge-PR durchgehen. Vom Use-Case über die Sitemap zum Clickdummy wechseln und Begriffe sowie Komponenten mit Informationsarchitektur, Styleguide und Design-System abgleichen. Bei der Projektwahl und einer Texteingabe die verwendeten Nuxt-UI-Komponenten und ihre Zustände mit dem Styleguide abgleichen. Auch den Wiedereinstieg nach einem Updatehinweis und den lokalen Weg vom Feature-Backlog über die Planung zu den Arbeitsständen prüfen.

## Offen

- Den Stand von #372 und die Vorschläge für [Watcher](https://github.com/MichaelKayos/Minimap/pull/383), [CLI-Server](https://github.com/MichaelKayos/Minimap/pull/384), [PR-Stacks](https://github.com/MichaelKayos/Minimap/pull/385) und [Backlog](https://github.com/MichaelKayos/Minimap/pull/387) zusammenführen. Bestehende und geplante Funktionen unterscheidbar halten.
- Die Sitemap aus Sicht des mobilen Clients zeichnen. Aktionen am Rechner dort ausweisen, wo sie für den weiteren Weg nötig sind.
- Die zentralen User Flows auswählen und visualisieren. Rückwege, fehlende Rechte und Verbindungsabbrüche berücksichtigen.

## Änderungen

<details>
<summary>Für Reviewer</summary>

Die Entscheidung für Nuxt UI ist im Bereich Remote Control und als Abgrenzung im Plan der Desktop-Komponentenbibliothek festgehalten. Die sechs Ergebnisse bleiben offen. Dieser Entwurf ändert keine Pakete und keinen Laufzeitcode.

</details>

## Prüfung

Die verknüpften Entwürfe sind die Ausgangspunkte für die spätere gemeinsame Durchsicht.

<!-- minimap-pr: pr-feature-remote-sitemap-815a4f9 -->

## Kommentare
