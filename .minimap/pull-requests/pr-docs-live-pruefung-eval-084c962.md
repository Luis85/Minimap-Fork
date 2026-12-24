---
schema_version: 3
id: "pr-docs-live-pruefung-eval-084c962"
title: "Live-Prüfung: Was der Befehl eval annimmt"
stage: "in-development"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-24T03:31:42.961Z"
blocked_by: []
arbeitsstand: null
branch: "docs/live-pruefung-eval"
base: "main"
worktree: null
created_at: "2026-12-24T03:31:42.961Z"
updated_at: "2026-12-24T03:31:42.961Z"
github: null
---

# Live-Prüfung: Was der Befehl eval annimmt

`pr-docs-live-pruefung-eval-084c962` · noch nicht auf GitHub · Stufe: in-development

## Worum es geht

`docs/howto/live-pruefung.md` zeigt `npm run live -- eval "…"`, sagt aber nicht, was der Befehl annimmt. Wer dort `await` oder mehrere Anweisungen schreibt, bekommt einen Fehler oder ein leeres Ergebnis. Die Anleitung soll es in höchstens drei Sätzen nennen. Zugleich dient dieser Pull Request als Probelauf der Autopiloten aus [Pull Request 333](https://github.com/MichaelKayos/Minimap/pull/333).

Zu tun:

- In `docs/howto/live-pruefung.md` beim Absatz zu `click`, `fill` und `text` ergänzen, was `eval` annimmt: ob nur ein Ausdruck oder auch mehrere Anweisungen gehen, ob ein Promise abgewartet wird und wie `await` geht. Dazu ein kurzes Beispiel im Fließtext.
- Jede Aussage an `scripts/dev/live.mjs` und am Verhalten von `page.evaluate` mit einem Text belegen, nicht raten.
- Sonst nichts ändern, vor allem nicht `scripts/dev/live.mjs`.

## Tickets

- keine

## Änderungen

- `docs/howto/live-pruefung.md`

## Prüfung

- [ ] `npm run check:fast`
- [ ] `CI grün` auf dem letzten Commit

## Von Hand prüfen

- nichts

## Offen

- nichts

## Kommentare
