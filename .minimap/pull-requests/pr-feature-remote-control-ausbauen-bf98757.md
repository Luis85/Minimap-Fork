---
schema_version: 3
id: "pr-feature-remote-control-ausbauen-bf98757"
title: "Remote Control ausbauen: Sessions, Pull Requests und native Sessions vom Handy starten"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-24T10:10:18.528Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/remote-control-ausbauen"
base: "main"
worktree: ".claude/worktrees/feature-remote-control-ausbauen"
created_at: "2026-12-24T10:10:18.528Z"
updated_at: "2026-12-24T11:48:33.919Z"
github:
  number: 358
  url: "https://github.com/MichaelKayos/Minimap/pull/358"
  node_id: "PR_kwDOWAAyNc8AAAABZx2hhA"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "254cd6b38d657de9042c4d295bda2479393d935f"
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
    passing: 7
    failing: 0
    pending: 0
    skipped: 20
    failing_names: []
  additions: 3169
  deletions: 0
  changed_files: 28
  commits: 3
  comments: 0
  closing_issues: []
  created_at: "2026-12-24T10:21:10Z"
  updated_at: "2026-12-24T11:48:33Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-24T11:48:33.919Z"
---

# Remote Control ausbauen: Sessions, Pull Requests und native Sessions vom Handy starten

`pr-feature-remote-control-ausbauen-bf98757` · [#358](https://github.com/MichaelKayos/Minimap/pull/358) · Stufe: in-development

## Worum es geht

Remote Control zeigt auf dem Handy alle laufenden Sessions dieses Rechners und die offenen Pull Requests mit Details und startet native Sessions. Eine Session, in die man nicht schreiben kann, zeigt ihren vollen Verlauf und führt mit „In neuem Chat fortsetzen“ weiter, auf dem Handy wie am Rechner.

## Tickets

Alle unter `.scratch/remote-control/issues/`.

- `01`, `02`: Clickdummies, angenommen
- `03` bis `13`: Nachprüfen, alle Kriterien belegt
- `15`: Rückmeldung vom iPhone (Chat statt Formular, Reiter oben, sechsstelliger Code, Kopplung in Safari), offen bis zum Test auf einem echten iPhone
- `14`: Clickdummy „Idee bis Backlog“, wartet auf dein Urteil

## Änderungen

- `src/renderer/src/phone/`: Handyseite als eigenes Vue-Bündel mit Tokens, Texten und Komponenten der App
- `src/main/remote-control/`, `src/main/adapters/remote-control/`, `src/shared/remote/`: Logik, Server und Protokoll
- Rechte je Gerät: „Sessions starten“ ist neu, anfangs aus und wird am Rechner vergeben. Zur Wahl stehen nur „Nur lesen“ und „Mit Freigabe“.
- Kopplung: Code aus sechs Ziffern, einmal, 30 Minuten, Ende nach fünf falschen. iPhone und iPad fragen vor dem Einlösen, ob Safari oder dieser Browser.
- Pull Requests kommen über die Fähigkeit `src/shared/capabilities/pull-request-view.ts`; das Handy liest sie nur.
- Leseansicht am Rechner: Wege unten, Werkzeuge aufklappbar, offene Frage im Verlauf, „In neuem Chat fortsetzen“
- Entscheidungen: `.scratch/remote-control/specs/ausbau.md`, ADR 0053 (vorgeschlagen)

## Prüfung

- [x] CI auf `46cdda56a` grün, mit `15` und dem Stand von `main`: [Lauf 51646204412](https://github.com/MichaelKayos/Minimap/actions/runs/51646204412)
- [x] Volle Prüfung auf `19248692c` grün: [Lauf 51623072847](https://github.com/MichaelKayos/Minimap/actions/runs/51623072847) mit Coverage, Plattform macOS und Windows samt Paketstart und allen Proben „Entfernen“
- [x] E2E der betroffenen Abläufe unter Linux grün: [Lauf 51623081493](https://github.com/MichaelKayos/Minimap/actions/runs/51623081493), darunter der neue Job 18 „Vom Handy aus weiterarbeiten“
- [x] Handyseite aus dem Linux-Paket ([Test-Build 51627749865](https://github.com/MichaelKayos/Minimap/actions/runs/51627749865)) und aus `npm run dev` abgerufen
- [x] Drei unabhängige Durchsichten: kein P0, alle acht P1 behoben
- [ ] `npm run quality:change`: lokal nicht gelaufen (Speicher), Coverage und fallow kommen aus der CI
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unten begründet

## Von Hand prüfen

- Auf dem iPhone den QR-Code scannen, „In Safari öffnen“ wählen und dort angemeldet sein
- Mit einem echten Handy koppeln, die Liste ansehen, eine Session lesen
- „Sessions starten“ am Rechner erlauben und vom Handy eine Session mit echtem Anbieter starten und unterbrechen
- Eine Session aus einem externen Terminal vom Handy in neuem Chat fortsetzen
- Eine Session im Worktree eines Pull Requests starten

## Offen

- Aus dem Paket wurde die Handyseite nur unter Linux aufgerufen, nicht unter macOS und Windows.
- E2E und Handyseite liefen in Chromium gegen einen Ersatz-Anbieter, nicht in WebKit und nicht mit Screenreader. Die E2E unter macOS und Windows laufen nachts oder mit `alle-systeme`.
- Abweichung vom Clickdummy: kein Wechsel zwischen Verlauf und Terminal, keine Einzelheiten zur Session, kein PR-Kennzeichen an der Session, keine PR-Wahl in „Neue Session“
- Eine Claude-Session im Terminal fehlt bis zu ihrer ersten Nachricht. Native Chats geschlossener Projekte zeigen keine Werkzeuge.
- ADR 0053 ist noch nicht bestätigt.

<!-- minimap-pr: pr-feature-remote-control-ausbauen-bf98757 -->

🤖 Generated with [Claude Code](https://claude.com/claude-code)

## Kommentare
