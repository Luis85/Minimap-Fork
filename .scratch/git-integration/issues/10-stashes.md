---
stage: build
---

# 10: Stashes

**What to build:** Ein zuklappbarer Abschnitt „Stashes“ listet die Stashes mit Nachricht, Branch und Zeit; Stash anlegen, Diff ansehen, anwenden, anwenden und entfernen, löschen.

**Type:** task

**Blocked by:** 03, 04, git/06

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] „Stash anlegen“ sitzt am Kopf von „Änderungen“; „Stashes“ ist ein eigener Abschnitt zwischen „Änderungen“ und „Verlauf“ (I17).
- [ ] „Stash“ legt einen Stash mit optionaler Nachricht an.
- [ ] Der Abschnitt listet alle Stashes mit Nachricht, Branch und Zeit; ein Klick zeigt Dateien, eine Datei ihren Diff im Feld (I15).
- [ ] „Anwenden“, „Anwenden und entfernen“ und „Löschen“ (nach Rückfrage) wirken auf den gewählten Stash; ein Konflikt beim Anwenden wird als Wort gezeigt.

Entscheidungen in [`../spec.md`](../spec.md).

## Comments
- 2026-12-13 (Orchestrator): Bau in Welle 3 angefangen und auf Wunsch des Nutzers abgebrochen; ungeprüfter Teilstand auf `wave/gi-10` (a4e24249e). Siehe [Übergabe](../handover.md).
- 2026-12-13 (Orchestrator): gebaut in Welle 3 (`a4e24249e`, `9f686eefe`, `e30ed797c`), Prüfung am Ende.
