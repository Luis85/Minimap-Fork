---
schema_version: 3
id: "pr-docs-konformitaet-2026-12-29-52a22f7"
title: "Konformitätsprüfung der Architektur mit Verbesserungsplan"
stage: "in-development"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-29T17:41:26.378Z"
blocked_by: []
arbeitsstand: null
branch: "docs/konformitaet-2026-12-29"
base: "feature/architektur-kennzahlen"
worktree: ".claude/worktrees/docs-konformitaet-2026-12-29"
created_at: "2026-12-29T17:41:26.378Z"
updated_at: "2026-12-29T17:41:26.378Z"
github: null
---

# Konformitätsprüfung der Architektur mit Verbesserungsplan

`pr-docs-konformitaet-2026-12-29-52a22f7` · noch nicht auf GitHub · Stufe: in-development

## Worum es geht

**Was:** Die erste Konformitätsprüfung nach dem neuen Ablauf, gelesen auf `29965edfef`: Bericht, Verbesserungsplan mit fünf Schritten und Startwert der Kennzahlen. Der Abschnitt „Zielarchitektur“ ist beim beobachteten Stand nachgezogen; Regeln und Ziele sind unverändert.

**Nutzen:** Es steht fest, wo Code und Ziel auseinandergehen und was zuerst kommt.

**Outcome:** Wichtigster Fund: Das Register der Sessions entfernt ab 500 beendeten Einträgen auch eigene Chats (sessions/104).

**Vorhaben:** Zielarchitektur

## Tickets

- Neu: architecture/167 (`needs-triage`), fünf Bestandslisten für Regeln, die niemand prüft
- Kommentar ergänzt: sessions/103, sessions/104, vertrag-und-ipc/04, vertrag-und-ipc/05

## Von Hand prüfen

- Den [Bericht](docs/review/architektur-soll-ist-2026-12-29.md) lesen, vor allem „Verbesserungsplan“

## Offen

- Baut auf #418 auf und kommt erst danach nach `main`.
- Kein zweiter Prüfer; Befund 2 ist aus dem Code gelesen, nicht nachgestellt.

## Änderungen

<details>
<summary>Für Reviewer</summary>

Nur Dokumente und Tickets, kein Code.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] `npm run quality:static` und sieben Regeltests (241 Fälle) grün
- [x] Fünf Tests zu Dokumenten (21 Fälle) grün, keine toten Links in den drei großen Dokumenten
- [ ] `npm run check:fast` nicht gelaufen
- [ ] `node tests/e2e/run.mjs --affected` nicht gelaufen, kein Code geändert
- [ ] `CI grün` auf dem letzten Commit

</details>

## Kommentare
