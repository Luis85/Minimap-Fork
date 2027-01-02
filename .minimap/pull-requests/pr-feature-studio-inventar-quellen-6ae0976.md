---
schema_version: 3
id: "pr-feature-studio-inventar-quellen-6ae0976"
title: "Studio – von der Laufzeit zur geprüften Quelle"
stage: "in-development"
claim:
  status: "released"
  since: null
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/studio-inventar-quellen"
base: "feature/app-rahmen-als-huelle"
worktree: null
created_at: "2026-12-23T00:02:36.333Z"
updated_at: "2026-12-27T11:38:12.859Z"
github:
  number: 331
  url: "https://github.com/MichaelKayos/Minimap/pull/331"
  node_id: "PR_kwDOWAAyNc8AAAABZQNCmg"
  state: "closed"
  draft: true
  author: "Luis85"
  assignees: []
  labels:
    - "stage:in-development"
  milestone: null
  head_sha: "2672c95d8d520087647754eacd8faca4aa6dc44c"
  head_repository: "MichaelKayos/Minimap"
  cross_repository: false
  maintainer_can_modify: false
  mergeable: "mergeable"
  merge_state: "clean"
  auto_merge: false
  review_decision: null
  review_requests: []
  reviews: []
  checks:
    passing: 2
    failing: 0
    pending: 0
    skipped: 21
    failing_names: []
  additions: 157
  deletions: 1
  changed_files: 5
  commits: 3
  comments: 1
  closing_issues: []
  created_at: "2026-12-23T00:03:36Z"
  updated_at: "2026-12-27T11:37:52Z"
  closed_at: "2026-12-27T11:37:52Z"
  merged_at: null
  merged_by: null
  synced_at: "2026-12-27T11:38:12.859Z"
---

# Studio – von der Laufzeit zur geprüften Quelle

`pr-feature-studio-inventar-quellen-6ae0976` · [#331](https://github.com/MichaelKayos/Minimap/pull/331) · Stufe: in-development

## Worum es geht

In Studio → Produktmodell → Laufzeiten ist sichtbar, welche Verbraucher denselben Dateiwächter nutzen. Als Nächstes soll ein Klick auf einen Verbraucher zur richtigen Stelle der geprüften Projektfassung führen. Der erste Fall ist die gemeinsame Überwachung von Board und Konfiguration in Minimap.

## Tickets

- `.scratch/studio-ecs/issues/15-inventar.md` · offen. 06, 07 und 09 liegen zur persönlichen Abnahme vor.

## Änderungen

- Grundlage ist main nach #317 und #280, Commit 565b2ce70.
- [Plan mit Anforderungen und Prüffällen](https://github.com/MichaelKayos/Minimap/blob/feature/studio-inventar-quellen/.scratch/studio-ecs/specs/quellnavigation.md)
- [Vorhandene Aktivitätsbilanz](https://github.com/MichaelKayos/Minimap/blob/feature/studio-inventar-quellen/.scratch/studio-ecs/research/registrierungen-317.md)

## Prüfung

Erster Abgleich der beiden Anmeldestellen und der Anforderungsspur. Die Produktumsetzung und die Abnahme sind offen.

## Von Hand prüfen

Zwei Verbraucher desselben Wächters auswählen, die Fundstellen vergleichen, dann die Quelle außerhalb der App ändern. Die bisherige Zuordnung darf keine andere Datei oder Fassung öffnen.

## Offen

Der Entwurf umfasst die Auswahl und Prüfung von Quellen. Projektweite Rekonstruktion, Freigabe von Änderungen über die Agenten-API und Paketveröffentlichung bleiben Folgeaufträge.

<!-- minimap-pr: pr-feature-studio-inventar-quellen-6ae0976 -->

## Kommentare

## Übergaben

### 2026-12-25 · Luis85

Freigegeben. Der Arbeitsstand ist gepusht (`7879678e4`), Stufe `in-development`; lokal liegt nichts mehr. Wer weitermacht, beginnt mit `claim-pr` und arbeitet zuerst `main` ein.

## Kommentare auf GitHub

- 2026-12-27 · Luis85 · Übernommen in #394 (Minimap Studio) mit allen Commits. Dort geht die Arbeit weiter. Der Branch bleibt bestehen. ([Link](https://github.com/MichaelKayos/Minimap/pull/331#issuecomment-8119384549))
