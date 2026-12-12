---
stage: build
---

# 20: Gemeinsamen Startdialog erweitern

**What to build:** Anbieter, Art, Konfigurationszeile und Entwurfserhalt in den vorhandenen Dialog einbauen.

**Type:** task

**Blocked by:** 16, 19, native-agent-sessions/07

**Status:** ready-for-agent

[Grundlage](../specs/bedienung.md) · [Lieferplan](../specs/lieferplan.md) · Codex-Terminal und Alltag

## Abnahmekriterien

- [ ] Die Prioritäten aus Q37, optionales Merken, unzulässige Kombinationen und Rückkehr vom Login sind getestet.
- [ ] Ein UI-Test öffnet mit Fakes Claude-Terminal, Codex-Terminal und Codex-Chat. Start bleibt ausdrücklich und vollständig per Tastatur möglich.

## Comments

12. Dezember 2026 · `npm run check` auf 7bec64f1e meldete in feste-texte.test.ts „expected [ …(7) ] to deeply equal []“ und in reichweite-der-shells.test.ts „expected [ …(32) ] to deeply equal [ …(27) ]“. 69c7ea2a6 legt die Texte im Katalog ab und führt die Anbindung des Direktstarts an einer Stelle zusammen. Beide Regelsuiten bestanden im Nachlauf. 22a0139e0 erhält die Worktree-Auswahl beim Wechsel oder verlangt bei fehlender Unterstützung eine neue Wahl.

12. Dezember 2026 · Welle 7, 285fa057c, 59acc75ab und 0b915ce32. Chromium mit Testtransport hat den Wechsel Chat → Terminal → Chat mit erhaltenem Namen sowie das Wiederöffnen des geteilten Workspace geprüft. Gemeinsame Prüfung folgt.
