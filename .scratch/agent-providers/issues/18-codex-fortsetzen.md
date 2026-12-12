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

12. Dezember 2026 · `npm run check` auf 7bec64f1e scheiterte in channels.test.ts mit „AssertionError: expected [ 'shell.startAgent' ] to deeply equal []“. 27bcddf3a verwendet `shell.start-agent` im IPC. Die Aufrufschnittstelle bleibt gleich.

12. Dezember 2026 · Erster gemeinsamer Lauf `npm run check`, Schritt typecheck in `src/main/ipc/routes/shell.ts`. Ausgabe vor Korrektur 3aef60ff4

```text
src/main/ipc/routes/shell.ts(125,28): error TS2304: Cannot find name 'Page'.
src/main/ipc/routes/shell.ts(127,23): error TS2304: Cannot find name 'Page'.
src/main/ipc/routes/shell.ts(139,28): error TS2304: Cannot find name 'Page'.
```

Der Typimport ist ergänzt. Nachlauf der Typprüfung erfolgreich. Tests für Direktstarts in 87eb05794 getrennt.

12. Dezember 2026 · Welle 8, 7e52e6b68. 55 gezielte Tests. Direkte Terminal-IDs sind beim Übernehmen und Fortsetzen gesperrt. Wiederanbindung nur mit dem aktuellen Schlüssel an dieselbe PTY. Externer Threadwechsel und Resume nicht freigegeben. Gemeinsame Prüfung folgt.
