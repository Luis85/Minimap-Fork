---
schema_version: 3
id: "pr-feature-remote-control-cli-8e8078d"
title: "Remote Control als sparsamen lokalen Server per CLI starten"
stage: "refinement"
claim:
  status: "claimed"
  since: "2026-12-26T11:40:42.214Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/remote-control-cli"
base: "feature/idee-bis-backlog"
worktree: ".claude/worktrees/feature-remote-control-cli"
created_at: "2026-12-26T11:40:42.214Z"
updated_at: "2026-12-26T12:36:35.751Z"
github:
  number: 384
  url: "https://github.com/MichaelKayos/Minimap/pull/384"
  node_id: "PR_kwDOWAAyNc8AAAABaWFulA"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:refinement"
  milestone: null
  head_sha: "d17c5c85734f01780bef88117fe0558c7c3821ea"
  head_repository: "MichaelKayos/Minimap"
  cross_repository: false
  maintainer_can_modify: false
  mergeable: "unknown"
  merge_state: "unknown"
  auto_merge: false
  review_decision: null
  review_requests: []
  reviews: []
  checks:
    passing: 2
    failing: 0
    pending: 0
    skipped: 12
    failing_names: []
  additions: 169
  deletions: 0
  changed_files: 2
  commits: 4
  comments: 0
  closing_issues: []
  created_at: "2026-12-26T11:43:15Z"
  updated_at: "2026-12-26T12:36:34Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-26T12:36:35.751Z"
---

# Remote Control als sparsamen lokalen Server per CLI starten

`pr-feature-remote-control-cli-8e8078d` · [#384](https://github.com/MichaelKayos/Minimap/pull/384) · Stufe: refinement

## Worum es geht

**Was:** Am lokalen Terminal wähle ich Projekte aus, kopple ein Handy und erteile ihm Rechte je Projekt. Das Handy kann dann ohne Desktopfenster an Sessions arbeiten. Nach einem Live-Update wähle ich selbst, wann ich die Handyseite neu starte.

**Nutzen:** Ein Rechner ohne bedienbaren Desktop reicht zum Einrichten und Arbeiten. Andere Projekte bleiben unsichtbar, auch wenn sie im selben Profil geöffnet werden.

**Outcome:** Annahme – die erste Session gelingt vom Handy aus. Der Leerlaufvergleich zeigt weniger Speicherverbrauch bei höchstens gleicher CPU-Zeit wie mit geöffneter Desktop-App.

![Im Clickdummy zeigt das Handy die Kennung. Am Rechner wird nur Website freigegeben.](https://raw.githubusercontent.com/MichaelKayos/Minimap/8b071f7c0405c0a7c30a19ce3576fa257646d524/terminal-1040.png)

**Vorhaben:** Von unterwegs weiterarbeiten

**Basis im Umsetzungsstack:** #372 (feature/idee-bis-backlog). Die Architektur folgt #369. Der Watcher #383 baut auf diesem PR auf.

## Tickets

**Erster Schritt** ist die Testmatrix in 84. Die Gerätewege warten auf die zugehörigen Tickets und die Nachprüfung in #369. [Architektur und Baufolge](https://github.com/MichaelKayos/Minimap/blob/feature/remote-control-cli/.scratch/remote-control/specs/cli-server.md) · [Entscheidung zur Freigabe](https://github.com/MichaelKayos/Minimap/blob/feature/remote-control-cli/docs/adr/0063-remote-control-am-lokalen-terminal.md) · [Clickdummy](https://github.com/MichaelKayos/Minimap/tree/feature/remote-control-cli/.scratch/remote-control/prototype/cli-server)

- [84 · Projektgrenzen als ausführbare Vertragsfälle festlegen](https://github.com/MichaelKayos/Minimap/blob/feature/remote-control-cli/.scratch/remote-control/issues/84-vertrag-der-projektfreigabe.md) · Einstieg
- [85 · Remote Control im bestehenden serve starten](https://github.com/MichaelKayos/Minimap/blob/feature/remote-control-cli/.scratch/remote-control/issues/85-serve-mit-projekten.md) · offen
- [86 · Gerätefreigaben je Projekt im Kern führen](https://github.com/MichaelKayos/Minimap/blob/feature/remote-control-cli/.scratch/remote-control/issues/86-geraet-an-projekt-binden.md) · offen
- [87 · Geräte im lokalen Terminal koppeln und entziehen](https://github.com/MichaelKayos/Minimap/blob/feature/remote-control-cli/.scratch/remote-control/issues/87-geraete-am-terminal.md) · offen
- [88 · Nur freigegebene Projekte über das Gerätetor ausliefern](https://github.com/MichaelKayos/Minimap/blob/feature/remote-control-cli/.scratch/remote-control/issues/88-projekte-ueber-das-tor.md) · offen
- [89 · Vom Handy aus eine Session starten und führen](https://github.com/MichaelKayos/Minimap/blob/feature/remote-control-cli/.scratch/remote-control/issues/89-session-ueber-geraetetor.md) · offen
- [90 · Freigabe und Kern getrennt beenden](https://github.com/MichaelKayos/Minimap/blob/feature/remote-control-cli/.scratch/remote-control/issues/90-freigabe-beenden.md) · offen
- [91 · Neue Handyseite im laufenden Server bereitstellen](https://github.com/MichaelKayos/Minimap/blob/feature/remote-control-cli/.scratch/remote-control/issues/91-handyseite-live-bereitstellen.md) · Releaseweg zu klären
- [92 · Updatehinweis und manuellen Neustart am Handy gestalten](https://github.com/MichaelKayos/Minimap/blob/feature/remote-control-cli/.scratch/remote-control/issues/92-updatehinweis-am-handy.md) · offen
- [93 · Leerlauf des Servers messen und begrenzen](https://github.com/MichaelKayos/Minimap/blob/feature/remote-control-cli/.scratch/remote-control/issues/93-server-leerlauf.md) · offen
- [94 · Server im installierten Paket mit zwei Geräten abnehmen](https://github.com/MichaelKayos/Minimap/blob/feature/remote-control-cli/.scratch/remote-control/issues/94-server-journey.md) · offen

## Von Hand prüfen

- Im Clickdummy den Beispielcode 426813 eingeben, die Kennung vergleichen und nur „Website“ freigeben. „Archiv“ bleibt unsichtbar.
- Ohne Startrecht beginnen, das Recht am Rechner erteilen und im Chat einen Entwurf schreiben. Update simulieren, Hinweis schließen und das Gerät entfernen.

## Offen

- Der Clickdummy wartet auf die fachliche Abnahme. Für 91 ist der vertrauenswürdige Releaseweg der separat aktualisierbaren Handyseite zu klären.
- Die Messung im installierten Paket und die Umsetzung der elf Tickets stehen aus.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Der vorgeschlagene Aufruf `minimap serve --remote --folder ./Website` erweitert den gemeinsamen Kern. Normales `minimap serve` bleibt unverändert.
- ADR 0063 begrenzt die Ausnahme zu E87, E148 und E203 aus #369 auf die ausdrückliche Freigabe am lokalen Terminal. Das Gerät arbeitet über das gemeinsame Tor.
- Der Entwurf mit Beispieldaten, die Tickets und die Architektur lassen sich ohne Änderung der Laufzeit oder vorhandener Profile zurücknehmen.

</details>

## Prüfung

- Die strenge Prüfung der Anforderungen ordnet alle sieben Anforderungen den Tickets zu. Die 33 Abnahmekriterien sind offen.
- Der Clickdummy wurde als einzelne HTML-Datei gebaut und bei 360 und 1040 Pixeln im Browser geprüft. Kopplung, Rechtewechsel, Updatehinweis, simulierter Neustart mit Entwurf und Widerruf liefen durch.

<!-- minimap-pr: pr-feature-remote-control-cli-8e8078d -->

## Kommentare
