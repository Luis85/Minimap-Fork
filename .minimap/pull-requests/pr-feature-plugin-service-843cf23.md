---
schema_version: 3
id: "pr-feature-plugin-service-843cf23"
title: "PluginService je Profil für Kern und Nutzer-Erweiterungen"
stage: "in-development"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2027-01-01T13:38:50.722Z"
blocked_by: []
arbeitsstand: null
branch: "feature/plugin-service"
base: "feature/session-dienst"
worktree: "."
created_at: "2027-01-01T13:38:50.722Z"
updated_at: "2027-01-01T13:38:50.722Z"
github: null
---

# PluginService je Profil für Kern und Nutzer-Erweiterungen

`pr-feature-plugin-service-843cf23` · noch nicht auf GitHub · Stufe: in-development

## Worum es geht

**Was:** Ein PluginService je Profil koordiniert die Erweiterungen nach Geltungsbereich.

**Nutzen:** Fenster, CLI und MCP sehen, welche Instanz verfügbar ist.

**Outcome:** Alte Hostmeldungen bleiben wirkungslos. Schaltaufträge schützen laufende Arbeit.

**Vorhaben:** Auf PR #30 aufbauen und die Entscheidung E414 mit erweiterungen/48 und 49 umsetzen.

## Tickets

- erweiterungen/48
- erweiterungen/49

## Von Hand prüfen

Zwei Projektfenster mit gleichnamigen Erweiterungen öffnen und den Fokus nach Wiederanmeldung prüfen.

## Offen

## Änderungen

<details>
<summary>Für Reviewer</summary>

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
