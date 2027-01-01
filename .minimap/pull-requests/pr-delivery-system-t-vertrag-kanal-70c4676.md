---
schema_version: 3
id: "pr-delivery-system-t-vertrag-kanal-70c4676"
title: "Delivery System T: Vertrag für Kanal und Factories"
stage: "in-review"
assignees: []
collaborators: []
features:
  - "delivery-system"
claim:
  status: "open"
  since: null
blocked_by: []
arbeitsstand: null
branch: "delivery-system/t-vertrag-kanal-und-factories"
base: "delivery-system/uebernahme-main"
worktree: null
created_at: "2027-01-01T20:29:21.919Z"
updated_at: "2027-01-01T20:29:21.919Z"
github: null
---

# Delivery System T: Vertrag für Kanal und Factories

`pr-delivery-system-t-vertrag-kanal-70c4676` · noch nicht auf GitHub · Stufe: in-review

## Worum es geht

**Was:** Das Format des Team-Kanals ist beschrieben, trägt eine Nummer und hat Beispiele zum Prüfen. Eine Anleitung regelt, wie eine Main-Factory und ihre Subfactories Arbeit übergeben, belegen, nachfragen und melden.

**Nutzen:** Zwei Cloud-Factories greifen nicht nach derselben Arbeit, und ihre Fragen lassen sich ohne Nachfragen beantworten. Minimaps Inbox kann den Kanal später lesen, ohne den Befehl nachzubauen.

**Outcome:** Der ganze Weg von der Übergabe bis zur Meldung geht allein mit Git und dem Kanal-Befehl.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/delivery-system/issues/25-kanalformat-als-vertrag.md` · Nachprüfen
- `.scratch/delivery-system/issues/44-uebergaben-zwischen-factories.md` · ein Kriterium offen
- Die Tickets 36 bis 46 und ihre Pläne kommen als Entwurf mit, daran ist nichts gebaut.

## Von Hand prüfen

1. `.claude/skills/session-channel/references/factories.md` lesen: Passt der Ablauf zu dem, was du dir vorstellst?

## Offen

- Kontonamen im Kanal erkennt der Befehl nicht, das ist nur eine Regel. Entscheidung des Nutzers, ob das genügt.
- Der Stapel aus Pull Requests ist mit dem Orchestrator abgestimmt, der Architekt hat noch nicht geantwortet.
- Nicht mit echten Sessions in zwei Cloud-Konten erprobt.
- Baut auf #42 auf und wird danach gemergt. Dessen CI ist rot, weil `src/main/device-sessions/directory.ts` auf `main` eine Zeile zu lang ist.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- `channel.mjs`: `format` in `kanal.json`, geprüft beim Lesen und vor jedem Schreiben; Befehl `format`; der Dateiname zählt als Kennung; Pfade unter `/home/` gelten als privat, außer `user` und `runner`; Fragen einer Rolle mit `factory: true` brauchen drei Zeilen.
- `team.mjs`: trägt dasselbe Format und lehnt ein fremdes ab.
- Beispiele unter `fixtures/session-channel/`, Tests `session-channel-format` und `session-channel-factories`.
- Geprüft unter Linux: 130 Tests von Kanal und Team, 2710 Tests, die Doku, Skills und Akten lesen, ESLint, oxlint auf den geänderten Dateien, `quality:change`.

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

## Kommentare
