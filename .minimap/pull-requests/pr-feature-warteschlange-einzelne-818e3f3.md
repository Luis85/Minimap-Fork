---
schema_version: 3
id: "pr-feature-warteschlange-einzelne-818e3f3"
title: "Einzelne Prüfungen warten aufeinander"
stage: "in-development"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-30T22:11:32.998Z"
blocked_by: []
arbeitsstand: null
branch: "feature/warteschlange-einzelne-pruefungen"
base: "main"
worktree: ".claude/worktrees/feature-warteschlange-einzelne-pruefungen"
created_at: "2026-12-30T22:11:32.998Z"
updated_at: "2026-12-30T22:11:32.998Z"
github: null
---

# Einzelne Prüfungen warten aufeinander

`pr-feature-warteschlange-einzelne-818e3f3` · noch nicht auf GitHub · Stufe: in-development

## Worum es geht

**Was:** Typprüfung, ESLint, oxlint und einzelne Vitest-Läufe warten von selbst aufeinander, auch wenn mehrere Chats sie in verschiedenen Worktrees starten. Auf einem kleinen Linux-Rechner läuft immer nur eine große Prüfung zur Zeit.

**Nutzen:** Mehrere Chats können nebeneinander arbeiten, ohne dass dem Rechner der Speicher ausgeht und Minimap oder andere Programme stocken. Niemand muss mehr an eine Sperre denken.

**Outcome:** Auf dem Rechner mit 8 GB laufen keine zwei großen Prüfungen mehr zugleich. Am 30.12. waren es drei, mit 1,1 GB freiem Speicher. Ob es wirkt, zeigt sich daran, dass keine Hintergrundbefehle mehr wegen Speichermangel enden.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/infrastructure/issues/46-typpruefung-und-eslint-in-die-warteschlange.md` · gebaut

## Von Hand prüfen

- In zwei Worktrees zugleich `npm run typecheck` starten: Der zweite nennt sofort, worauf er wartet, und startet danach von selbst.

## Offen

- Auch ein Test über eine einzelne Datei wartet auf einem kleinen Rechner auf einen laufenden Bau oder E2E-Lauf. Ohne Warten: `MINIMAP_WARTESCHLANGE=aus`.
- Ein direktes `npx eslint` wartet nicht. Der Weg dafür ist `npm run lint:eslint -- <Dateien>`.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- `scripts/lib/machine-lock.mjs`: nimmt die Sperre, die Sessions schon von Hand nehmen, über einen Helfer mit `flock`. Endet der Befehl, auch hart, ist sie frei. Ob ein Vorfahr sie schon hält, steht in `/proc`.
- `machine-queue.mjs`: auf einem kleinen Linux-Rechner erst die Sperre, dann die Marke. Diese Reihenfolge verhindert, dass zwei Befehle aufeinander warten.
- `vitest.config.ts`: Ein Lauf mit `run` stellt sich an, die Beobachtung nicht.
- `npm run lint` über alles läuft dadurch auf kleinen Linux-Rechnern unter der vorhandenen Speichergrenze.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] Tests mit echten Prozessen für Warten, Abbruch und verschachtelten Aufruf
- [x] Probe mit den echten Befehlen
- [ ] `CI grün` auf dem letzten Commit

</details>
