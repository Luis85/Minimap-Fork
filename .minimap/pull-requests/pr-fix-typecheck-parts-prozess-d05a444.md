---
schema_version: 3
id: "pr-fix-typecheck-parts-prozess-d05a444"
title: "Typdateien-Test rechnet in eigenem Prozess"
stage: "in-review"
assignees: []
collaborators: []
features: []
claim:
  status: "open"
  since: null
blocked_by: []
arbeitsstand: null
branch: "fix/typecheck-parts-zeitgrenze"
base: "main"
worktree: null
created_at: "2027-01-02T06:29:23.000Z"
updated_at: "2027-01-02T06:29:23.000Z"
github: null
---

# Typdateien-Test rechnet in eigenem Prozess

`pr-fix-typecheck-parts-prozess-d05a444` · noch nicht auf GitHub · Stufe: in-review

## Worum es geht

**Was:** Ein Test, der Typdateien prüft, rechnet jetzt in einem eigenen Prozess.

**Nutzen:** Pull Requests werden nicht mehr rot, nur weil dieser Test knapp über seiner Zeitgrenze liegt.

**Outcome:** Der Test braucht auch mit gemessener Testabdeckung nur noch ein gutes Drittel der Zeit. Seine Grenze von 60 Sekunden bleibt.

**Vorhaben:** neben der Roadmap

## Tickets

keine

## Von Hand prüfen

nichts

## Offen

- Gemessen unter Linux. Die Zeit in der CI zeigt erst ein voller Lauf, der Entwurf misst keine Testabdeckung.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Anlass: `typecheck-parts.test.ts`, „hat .d.ts, die sich nicht widersprechen“ für `tsconfig.web.json`, brauchte in Lauf 53257223162 im Fork 61,1 s. Davor waren es in den Jobs mit Testabdeckung 42,0 s, 47,7 s und 59,8 s, im Job mit Node 26 ohne sie 10 bis 15 s.
- Ursache: Die Messung der Testabdeckung bremst alles im Testprozess, auch den TypeScript-Prüfer. Lokal derselbe Fall: 12,2 s ohne, 34,3 s mit `--coverage`.
- Jetzt rechnet `declaration-errors.testutil.ts` in einem eigenen Prozess: 12,3 s ohne, 13,0 s mit `--coverage`.
- Was geprüft und erwartet wird, ist unverändert. Endet der Prozess mit einem Fehler, wird der Test rot. Dass ein Widerspruch zweier `.d.ts` gefunden wird, prüft der vorhandene Fall mit `TS2717` über denselben Weg.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] `npx vitest run --project node-io tests/unit/scripts/typecheck-parts.test.ts`: 47 von 47
- [x] `npm run quality:change`
- [x] `npm run check:push`
- [ ] `CI grün` auf dem letzten Commit

</details>

## Kommentare
