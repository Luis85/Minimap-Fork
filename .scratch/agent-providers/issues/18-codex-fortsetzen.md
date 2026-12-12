---
stage: build
---

# 18: Gesicherte Codex-Bindung und Fortsetzung umsetzen

**What to build:** Nur die in 03 nachgewiesenen Wege für Bindung, internen Threadwechsel und Resume aktivieren.

**Type:** task

**Blocked by:** 17

**Status:** ready-for-agent

[Grundlage](../specs/codex.md) · [Lieferplan](../specs/lieferplan.md) · Codex-Terminal und Alltag

## Abnahmekriterien

- [ ] Ein Wechsel in der CLI bewahrt alte Ticketbezüge und bindet nur eindeutig identifizierte Gespräche. Unklarer Besitz sperrt Fortsetzen.
- [ ] Ein konkurrierender externer Lauf, falsches Konto und unbestätigtes Ende erzeugen keinen zweiten Schreiber. Ohne positiven Nachweis bleibt der Weg experimentell.

## Comments

12. Dezember 2026 · Welle 8, 7e52e6b68. 55 gezielte Tests. Direkte Terminal-IDs sind beim Übernehmen und Fortsetzen gesperrt. Wiederanbindung nur mit dem aktuellen Schlüssel an dieselbe PTY. Externer Threadwechsel und Resume nicht freigegeben. Gemeinsame Prüfung folgt.
