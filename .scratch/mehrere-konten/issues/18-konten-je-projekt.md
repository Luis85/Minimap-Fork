---
stage: build
description: "Wählen, welche Konten in einem Projekt gelten."
---
# 18: Konten je Projekt wählen

**What to build:** Unter Einstellungen › Anbieter › Konten wählt der Nutzer, welche Konten im offenen Projekt gelten; jeder Start hält sich daran.

**Type:** task

**Blocked by:** keine

**Status:** ready-for-agent

**Plan:** [Entwurf](../specs/konten.md) D19, D21, Q3, Q15 · [ADR 0037](../../../docs/adr/0037-konten-als-eigene-konfigurationsordner.md)

## Abnahmekriterien

- [ ] Ohne Auswahl gelten alle Konten. Mit Auswahl gelten nur die gewählten, und ein später eingetragenes ist aus.
  - Prüfung: critical · Test der Regel und des Speicherns · studio
- [ ] Kein Weg startet Claude oder Codex in einem ausgeschalteten Konto: Chat, Terminal, Hintergrund, Autopilot, Inbox, Workflows und Commit-Vorschlag.
  - Prüfung: critical · Test je Weg, Review · manual
- [ ] Die Auswahl gilt in Unterordnern und Worktrees des Projekts und nicht in anderen Projekten. Eine unlesbare Auswahl erlaubt kein Konto.
  - Prüfung: critical · Test · manual
- [ ] Der Startdialog zeigt ausgeschaltete Konten nicht als wählbar. Ist das Standardkonto aus, bleibt es gewählt, „Starten“ ist gesperrt und der Grund steht da.
  - Prüfung: standard · Komponententest · studio
- [ ] Eine Ordnerregel mit `instances: ["claude"]` erlaubt jedes Konto von Claude.
  - Prüfung: review · Test · manual

## Comments

2026-12-24: Angelegt nach den Entscheidungen D19 bis D22.
