---
schema_version: 3
id: "pr-feature-server-ereignisse-499ff7c"
title: "Ereignisse und Leistung im Terminal des Servers"
stage: "in-development"
assignees:
  - "Luis85"
collaborators: []
features:
  - "remote-control"
claim:
  status: "claimed"
  since: "2026-12-31T00:52:30.356Z"
blocked_by: []
arbeitsstand: null
branch: "feature/server-ereignisse-leistung"
base: "main"
worktree: ".claude/worktrees/feature-server-ereignisse-leistung"
created_at: "2026-12-31T00:52:30.356Z"
updated_at: "2026-12-31T00:52:30.356Z"
github: null
---

# Ereignisse und Leistung im Terminal des Servers

`pr-feature-server-ereignisse-499ff7c` · noch nicht auf GitHub · Stufe: in-development

## Worum es geht

**Was:** Das Menü im Terminal des Servers bekommt zwei neue mitlaufende Ansichten: „Ereignisse“ zeigt in Worten, was im Server geschieht, „Leistung“ führt auf Wunsch ein Leistungsprotokoll.

**Nutzen:** Wer den Server im Terminal betreibt, sieht dort, welche Session arbeitet oder wartet und ob der Server gerade ausgelastet ist, ohne Werkzeug daneben.

**Outcome:** Hänger und wartende Sessions lassen sich am Terminal erkennen und zeitlich einordnen. Annahme: Der Nutzer lässt das Leistungsprotokoll mitlaufen, wenn der Server zäh wirkt.

```text
Leistung · alle Messungen · läuft mit
Schreibt alle 5 Sekunden mit, auch wenn du die Ansicht verlässt. S beendet das.
             Last  Speicher     frei    Chats  längste Pause
01:48:54      1 %    249 MB  4197 MB        0            0 s
```

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/remote-control/issues/516-ereignisse-und-leistung-im-menue.md` · gebaut, offen ist die Nutzung durch den Nutzer
- `.scratch/remote-control/issues/482-menue-im-terminal-des-servers.md` · letztes Kriterium vom Nutzer bestätigt

## Von Hand prüfen

- Ereignisse am echten Server ansehen, während ein Chat arbeitet
- Leistungsprotokoll starten, Ansicht verlassen, später wieder öffnen

## Offen

- Sessions stehen mit dem Anfang ihrer Kennung da, nicht mit ihrem Titel: Das Journal der Ereignisse nennt keine Inhalte.
- Terminals unter Windows und macOS sind nicht ausprobiert.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- `serve-rolling.ts`: gemeinsame mitlaufende Ansicht, aus `serve-log.ts` herausgelöst
- `serve-events.ts` liest das vorhandene Journal (ADR 0027) über `event-journal/tail.ts`, `serve-performance.ts` die neue `performance.log`
- `diagnostics/performance-log.ts`: der Hauptprozess misst sich selbst, nur Zahlen, aus bis zum Auftrag des Terminals
- Leitung zwischen CLI und Kern: `ready` nennt `files` statt `log`; neu sind der Auftrag `performance` und die Antwort `performance-log`

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] Unit-Tests der betroffenen Bereiche und gezielte Typprüfung lokal
- [x] Lauf im Pseudo-Terminal mit Testprofil
- [ ] `CI grün` auf dem letzten Commit

</details>

## Kommentare
