---
schema_version: 3
id: "pr-feature-session-nachrichten-13eefc7"
title: "Nachrichten zwischen Sessions: Stand, Entscheidungen und zwei Lücken"
stage: "refinement"
assignees:
  - "Luis85"
claim:
  status: "claimed"
  since: "2026-12-30T18:02:26.239Z"
collaborators: []
blocked_by: []
features:
  - "agent-inbox"
  - "minimap-agenten"
  - "remote-control"
arbeitsstand: null
branch: "feature/session-nachrichten"
base: "main"
worktree: ".claude/worktrees/feature-session-nachrichten"
created_at: "2026-12-30T18:02:26.239Z"
updated_at: "2026-12-30T18:02:45.348Z"
github: null
---

# Nachrichten zwischen Sessions: Stand, Entscheidungen und zwei Lücken

`pr-feature-session-nachrichten-13eefc7` · noch nicht auf GitHub · Stufe: refinement

## Worum es geht

**Was:** Ein Plan, der zeigt, wie Agenten einander schreiben und auf Ereignisse warten können: was es schon gibt, was geplant ist und was fehlt. Dazu zwei neue Tickets und geschärfte Regeln für Nachrichten zwischen Chats. Gebaut wird hier noch nichts.

**Nutzen:** Heute trägt man Nachrichten von Hand von einem Chat in den anderen. Bisher standen die Pläne dazu an mehreren Stellen und widersprachen sich bei Freigabe und Grenzen.

**Outcome:** Annahme: Ein Agent richtet einem anderen Chat etwas aus, und der Nutzer gibt es nur noch frei.

```mermaid
flowchart LR
  A["Agent in Chat A"] -->|"Nachricht, mit Freigabe"| P["Post von Minimap"]
  P -->|"sobald B frei ist"| B["Agent in Chat B"]
  B -->|"eine Antwort"| P
  P --> A
```

**Vorhaben:** Agenten und Mensch arbeiten über Minimap zusammen

## Tickets

- `.scratch/agent-inbox/issues/73-spike-session-im-terminal-wecken.md` · neu, bereit
- `.scratch/minimap-agenten/issues/01-dauerhafte-abos-eines-agenten.md` · neu, wartet auf Klärung und die Laufzeit der Agenten
- `.scratch/remote-control/issues/253-agent-schreibt-gezielt-einer-session.md` · Kriterien geändert, bereit
- `.scratch/sessions/issues/86-sessions-schreiben-uebergabe-unter-sessions-und-post-zwische.md` · Kommentar ergänzt, wartet auf andere

## Von Hand prüfen

nichts

## Offen

- Die Projektleitung trägt ein, wann 253 gebaut wird; der Nutzer will es vorziehen.
- Die Regel, dass Abos auch ohne Autopilot gelten, fehlt noch in der Zielarchitektur (E39).
- Ob Watcher und dauerhafte Abos dieselbe Regel sind, ist vor dem Bau von minimap-agenten/01 zu klären.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Neuer Plan `.scratch/agent-inbox/specs/session-nachrichten.md`, verlinkt in den Specs von `agent-inbox` und `minimap-agenten`.
- 253, vom Nutzer am 30.12.2026 entschieden: eine Antwort je Nachricht statt sechs Zügen, Freigabe je Zielsession für höchstens acht Stunden, dazu Hinweise, die keinen Lauf starten.
- Nur Dokumentation und Tickets, kein Code.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [ ] `npm run check:push` · Format und Regeltests grün, danach am Speicher des Rechners abgebrochen; den Rest prüft die CI
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

`check:fast`, E2E und `quality:change` entfallen: Es ändern sich nur Markdown-Dateien.

</details>
