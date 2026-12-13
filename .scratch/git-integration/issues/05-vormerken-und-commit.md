# 05: Vormerken, Commit, Amend

**What to build:** Im Abschnitt „Änderungen“ lassen sich ganze Dateien vormerken und zurücknehmen; darunter ein Feld für die Nachricht mit „Commit“ und „Amend“.

**Type:** task

**Blocked by:** 03, 04, git/06

**Status:** needs-triage

## Abnahmekriterien

- [ ] Jede Datei unter „Änderungen“ lässt sich vormerken und zurücknehmen, dazu „Alle vormerken“ und „Alle zurücknehmen“; vorgemerkte und nicht vorgemerkte Dateien stehen getrennt.
- [ ] „Commit“ ist nur mit Nachricht und vorgemerkten Dateien möglich; danach ist das Feld leer und der Verlauf zeigt den neuen Commit.
- [ ] „Amend“ ändert den letzten Commit (Nachricht und vorgemerkte Dateien); ist er schon gepusht, fragt Minimap vorher nach (I10).
- [ ] Keine Teile einer Datei vormerken (I10).

Entscheidungen in [`../spec.md`](../spec.md).

## Comments
