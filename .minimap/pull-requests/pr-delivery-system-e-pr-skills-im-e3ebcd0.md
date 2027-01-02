---
schema_version: 3
id: "pr-delivery-system-e-pr-skills-im-e3ebcd0"
title: "Delivery System E: Pull-Request-Skills im frischen Klon"
stage: "in-review"
assignees: []
collaborators: []
claim:
  status: "open"
  since: null
blocked_by: []
arbeitsstand: null
branch: "delivery-system/e-pr-skills-im-frischen-klon"
base: "main"
worktree: null
created_at: "2026-12-28T13:59:39.040Z"
updated_at: "2026-12-28T13:59:39.040Z"
github: null
---

# Delivery System E: Pull-Request-Skills im frischen Klon

`pr-delivery-system-e-pr-skills-im-e3ebcd0` · noch nicht auf GitHub · Stufe: in-review

## Worum es geht

**Was:** Die Akten der Pull Requests lassen sich gleich nach dem Klonen anlegen und ändern, ohne vorher etwas zu installieren.

**Nutzen:** Eine neue Factory-Session kann sofort Arbeit übernehmen. Bisher brach das gemeinsame Skript, das 14 Skills nennen, im frischen Klon ab, und die Befehle für Worktrees auch. Jetzt reicht Node.

**Outcome:** Ein Klon ohne installierte Pakete legt eine Akte an, ändert sie und gleicht sie mit GitHub ab.

```mermaid
flowchart LR
  Q[Quelltext unter scripts/] -->|npm run pr-record:build| B[eine lesbare Datei beim Skill claim-pr]
  B --> S[14 Skills rufen sie auf, nur mit Node]
  Q -.->|Test und check:push vergleichen| B
```

**Vorhaben:** Mehrere Factories vom Handy steuern

## Tickets

- `.scratch/delivery-system/issues/07-pr-skills-ohne-npm-install.md` · in der Prüfspalte

## Von Hand prüfen

- In einem frischen Klon ohne `npm install`: `node .claude/skills/claim-pr/pr-record.mjs --new --title Probe --branch probe/x`

## Offen

- Die Skills `idea` und `pr-report` laden weitere Pakete und brauchen `npm install` weiterhin.
- `worktree:add -- --pr <n>` nutzt `gh pr`; das lehnen Cloud-Sessions ab. Steht in Ticket 45.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- `.claude/skills/claim-pr/pr-record.mjs` ist jetzt erzeugt (rund 9.000 Zeilen, darin das Paket `yaml`). Sein Quelltext zog nach `scripts/pr-record/run.mjs` (Einstieg: `scripts/package/pr-record-entry.mjs`). Dort prüfen ihn jetzt auch Typprüfung, ESLint und fallow; am Verhalten ändert sich nichts.
- Die erzeugte Datei steht neben `diagrams.mjs` in den Ausnahmen von ESLint und oxlint. Sonst ist keine Prüfung ausgenommen.
- Der Bau ist mit dem Projekt-Kit geteilt (`scripts/lib/readable-bundle.mjs`). Die Vorlage des Kits bleibt Byte für Byte gleich.
- `scripts/lib/worktree-commands.mjs` liest zwei Antworten von `gh` mit `asObject` statt mit Valibot.
- Delivery System 1.6. Keine Änderung an `src/`.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] Tests der Akten, Worktrees, Skills und des Projekt-Kits
- [x] `npm run quality:change`
- [x] `npm run check:push`
- [ ] Voller CI-Lauf auf dem letzten Commit

</details>

## Kommentare
