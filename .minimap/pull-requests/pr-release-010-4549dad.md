---
schema_version: 3
id: "pr-release-010-4549dad"
title: "Release 0.1.0: Weg zur Veröffentlichung"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-30T16:08:34.659Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "release/0.1.0"
base: "main"
worktree: ".claude/worktrees/halt-372-reste"
created_at: "2026-12-30T16:08:34.659Z"
updated_at: "2026-12-30T18:09:32.022Z"
github:
  number: 428
  url: "https://github.com/MichaelKayos/Minimap/pull/428"
  node_id: "PR_kwDOWAAyNc8AAAABbnWkvg"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "f2c499c2b0de12ca470341d45ed7027dd13fd1af"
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
    skipped: 30
    failing_names: []
  additions: 1260
  deletions: 28
  changed_files: 37
  commits: 78
  comments: 0
  closing_issues: []
  created_at: "2026-12-30T18:09:07Z"
  updated_at: "2026-12-30T18:09:10Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-30T18:09:32.022Z"
---

# Release 0.1.0: Weg zur Veröffentlichung

`pr-release-010-4549dad` · [#428](https://github.com/MichaelKayos/Minimap/pull/428) · Stufe: in-development

## Worum es geht

**Was:** Der Plan für die erste öffentliche Fassung von Minimap: was schon fertig ist, was noch fehlt und in welcher Reihenfolge es kommt. Dieser Pull Request enthält nur Planung und Tickets, keine Änderung an der App.

**Nutzen:** Der Weg bis zur Veröffentlichung steht an einer Stelle, statt verteilt über mehrere Sessions und Branches.

**Outcome:** 0.1.0 erscheint, sobald alle sechs Phasen fertig sind und der Nutzer die Veröffentlichung freigibt. Einen Termin gibt es nicht.

**Vorhaben:** neben der Roadmap

## Phasen

Jede Phase wird ein eigener Entwurf und einzeln freigegeben. B und A zuerst, dann C, D und E, zuletzt F.

| Phase | Inhalt | Tickets | Stand | Prüfung vor dem Merge |
| --- | --- | --- | --- | --- |
| **A. Gemeinsamer Stand** | Release-Stand aus dem Fork mit `main` zusammenführen: Updates, Pakete, Datenschutz beim Schreiben | updates/02 bis 06, 08, 09, release/04, 05, 10 | im Fork zusammengeführt und am 30.12.2026 gegengelesen (`06ac6f2f17`), nichts verloren gegangen; codex-1 übernimmt noch das heutige `main`, dann folgen ein zweites Gegenlesen und die CI | volle CI, Pakete für Windows und Linux, Gegenlesen von `app-data` und `native-sessions.ts` |
| **B. Nichts geht verloren** | Nachricht verloren oder doppelt; Lauf bricht bei unbekanntem Ereignis ab; gelöschter Arbeitsstand geht mit | native-agent-sessions/122 und 123, remote-control/461 und 490; native-agent-sessions/127 (über 50 Verweise gehen hinaus, die Runde fehlt danach im Verlauf; Fund von codex-2) | 122 ist fast fertig, codex-2 arbeitet wieder daran; 461 ist in `main` (#431); 490 behebt codex-1; 123 noch nicht nachgestellt | unabhängige Prüfung je Ticket, Probe mit echter CLI |
| **C. Electron** | Umstellung auf 45.8.3 | release/05, Nr. 16 | vom Nutzer entschieden, nicht begonnen | Paketprobe, volle CI |
| **D. Probleme melden** | Feedback als GitHub-Issue, Vorlagen | release/06, release/08 | 08 in Arbeit | Datenschutz, Bedienung |
| **E. Reste am Handy** | Herkunft, Berichte, Abgleichzeile, kleine Punkte | remote-control/351, 353, 356, 384, 436, 465; 339, 357, 358; 311 Teil 1; 366, 370, 398, 399, 430 | nicht begonnen | Bilder bei 320 und 390 Pixel |
| **F. Abnahme** | Server läuft ab dem 30.12.2026 laufend auf `main`; Messung, Claude-Lauf über 30 Minuten, iPhone mit VoiceOver, saubere Rechner, Profilumzug | release/03, 09, 11, remote-control/445 | wartet auf A bis E | durch den Nutzer |

Schon in `main`: #372 (Remote Control am Handy, Server ohne Fenster, getrennte Dateien je Chat) und der Schutz vor Datenverlust in Dateien, Entwürfen und Arbeitsständen.

## Tickets

- `.scratch/releases/plan/0.1.0.md` · Umfang und Freigabekriterien, um die Phasen ergänzt
- `.scratch/remote-control/issues/463` bis `477` · neu aufgenommen; davon gehört nur 465 zu 0.1.0, 466 ist schon in #372 behoben
- `.scratch/native-agent-sessions/issues/127-mehr-als-fuenfzig-verweise.md` · neu, offen, Phase B

## Von Hand prüfen

- Vertrauliche Sicherheitsmeldungen auf GitHub einschalten; das kann nur, wer das Repository verwaltet
- Release Notes und Texte freigeben

## Offen

- Die 77 Tickets sind am 30.12.2026 durchgesehen, 68 bleiben im Umfang, 490 kam danach dazu: 23 mit allen Kriterien abgehakt (schließt nur der Nutzer), 4 brauchen nur noch einen Nachweis, 6 eine Prüfung von Hand unter Windows, 35 müssen rein. Einzelheiten: `.scratch/remote-control/koordination/release-0.1.0.md`, Abschnitt „Durchsicht der 77 Tickets“.
- Vom Nutzer am 30.12.2026 entschieden, nach 0.1.0: macOS (testarchitektur/10, prozesse-und-zusammenbau/09), die Messung mit zehn Sessions (terminal/17 bis 21), die Probe mit externen Nutzern (release/07), das echte Update (updates/07, mit dem zweiten Release) und der Diagnose-Export (release/13, abgetrennt von release/06).
- In die Release Notes gehören: kein Paket für macOS, rote Prüfungen dort, zehn Sessions nicht gemessen.
- Der nächtliche E2E-Lauf auf `main` war in den letzten fünf Nächten rot. Für 0.1.0 zählt er unter Windows und Linux am Release-Commit, macOS wird nur berichtet. Der erste Lauf mit #372 steht noch aus.
- `updates/08` und `updates/09` haben in `main` noch kein Ticket und fehlen im Umfang.
- Kurze Stillstände am Server um 1,2 s beim Abruf vom Handy, Ursache nicht belegt
- Zwei lange Stillstände am Server (8,9 und 11,4 s), unmittelbar nach dem Entfernen von Worktrees; noch nicht nachgestellt
- Nicht in 0.1.0: remote-control/376 bis 378, 380 mit 386, 352, 467 bis 469 und alles für 0.1.2 und später

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Nur Dateien unter `.scratch/` und dieser Datensatz, kein Produktcode

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] Aus `npm run check:push` einzeln: Formatprüfung und die sieben Regeltests. ESLint entfällt, es ist kein Code geändert.
- [ ] `oxlint` lief hier nicht: `check:push` lässt es auf kleinen Rechnern aus (#429). Die CI prüft es, soweit sie es bei reinen Dokumenten startet.
- [x] Auf private Angaben durchgesehen, auch die einzelnen Commits
- [ ] `Entwurf grün` auf dem letzten Commit

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-release-010-4549dad -->

## Kommentare
