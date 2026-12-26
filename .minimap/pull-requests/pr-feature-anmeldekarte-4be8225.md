---
schema_version: 3
id: "pr-feature-anmeldekarte-4be8225"
title: "Anmeldekarte: ein sauberer Weg zum eigenen Abo"
stage: "design"
claim:
  status: "claimed"
  since: "2026-12-26T16:00:51.479Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/anmeldekarte"
base: "main"
worktree: "artifacts/tmp/anmeldekarte"
created_at: "2026-12-26T16:00:51.479Z"
updated_at: "2026-12-26T17:02:19.384Z"
github:
  number: 392
  url: "https://github.com/MichaelKayos/Minimap/pull/392"
  node_id: "PR_kwDOWAAyNc8AAAABaZ0A3A"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:design"
  milestone: null
  head_sha: "c5d3376c097bc24104a399f2ca439e10e1ba4932"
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
    passing: 0
    failing: 0
    pending: 0
    skipped: 0
    failing_names: []
  additions: 848
  deletions: 14
  changed_files: 21
  commits: 1
  comments: 0
  closing_issues: []
  created_at: "2026-12-26T17:02:16Z"
  updated_at: "2026-12-26T17:02:19Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-26T17:02:19.384Z"
---

# Anmeldekarte: ein sauberer Weg zum eigenen Abo

`pr-feature-anmeldekarte-4be8225` · [#392](https://github.com/MichaelKayos/Minimap/pull/392) · Stufe: design

## Worum es geht

**Was:** Eine einheitliche Anmeldekarte für Claude und ChatGPT, in den Einstellungen, beim Start einer Session, im Chat und auf dem Handy. Dahinter läuft immer der offizielle Weg des Anbieters. Dieser Pull Request enthält bisher den Clickdummy, die Entscheidungen und die Tickets.

**Nutzen:** Heute sieht die Anmeldung je Anbieter anders aus und führt oft durch ein Terminal. Künftig reicht ein Klick, der Browser öffnet sich, und die Karte sagt, ob es geklappt hat. Läuft eine Anmeldung mitten im Chat ab, bleibt die Nachricht erhalten.

**Outcome:** Annahme – wer ein Abo hat, meldet sich ohne Terminal und ohne Anleitung an. Zu erkennen daran, dass das Terminal bei einer gelungenen Anmeldung am Rechner nie aufgeht.

![Drei Anmeldekarten untereinander: Claude wartet auf den Browser, der ChatGPT-Chat ist angemeldet, das Codex-Terminal ist abgemeldet](https://raw.githubusercontent.com/MichaelKayos/Minimap/2b55bdbbacdef650c6107d72450abb18702d8c8e/claude-browser-900.png)

**Vorhaben:** Mehrere Konten je Projekt

## Tickets

- `.scratch/mehrere-konten/issues/25-clickdummy-anmeldekarte.md` · gebaut, wartet auf die Sichtung
- `.scratch/mehrere-konten/issues/26-anmeldekarte-am-rechner.md` · offen
- `.scratch/mehrere-konten/issues/27-codex-terminal-mit-code.md` · offen, Ausgabe der Codex-CLI fehlt
- `.scratch/mehrere-konten/issues/28-anmelden-vom-handy.md` · offen, braucht eine echte Anmeldung
- `.scratch/mehrere-konten/issues/29-chat-nach-abgelaufener-anmeldung.md` · offen
- `.scratch/mehrere-konten/issues/30-gemini-und-ollama-anmeldung.md` · offen
- `.scratch/mehrere-konten/issues/16-codex-chat-mit-anmeldung-der-cli.md` · entfällt, der Chat behält seine Anmeldung
- `.scratch/mehrere-konten/issues/07-…`, `12-…`, `13-…` · an die neuen Entscheidungen angepasst

## Von Hand prüfen

- Clickdummy ansehen: `npm run clickdummy -- mehrere-konten/anmeldekarte`, dann `#einstellungen`, `#chat-abgelaufen` und `#handy`.
- Die Vorschläge D34 bis D36 im Entwurf bestätigen oder ändern.

## Offen

- Ob die Claude-Anmeldung vom Handy durchläuft, ist nicht mit einem echten Konto geprüft. Der Befehl nennt einen Link und nimmt einen Code an.
- Ob Minimap Link und Code in der Karte zeigen darf, ist nach den Bedingungen von Anthropic ungeklärt.
- Die Anmeldung mit Code ist bei Codex Beta und muss im ChatGPT-Konto erlaubt sein.
- Ein kostenpflichtiges oder gehostetes Angebot braucht eine eigene Klärung mit beiden Anbietern.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Entwurf `specs/konten.md`: D31 bis D33 beschlossen, D34 bis D36 Vorschläge. D33 ersetzt D28.
- ADR 0037: Die eigene Anmeldung des Codex-Chats ist eine dauerhafte Ausnahme.
- Recherche: Nachtrag mit den aktuellen Regeln von OpenAI und Anthropic.
- Clickdummy `prototype/anmeldekarte/`: zwölf Zustände, zwei Randfälle. Nichts unter `src/` ist geändert.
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

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-anmeldekarte-4be8225 -->

## Kommentare
