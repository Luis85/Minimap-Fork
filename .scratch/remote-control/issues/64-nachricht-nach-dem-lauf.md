# 64: Eine Nachricht wartet auf das Ende des Laufs

**What to build:** Wer im Lauf etwas nachreicht, das der Anbieter nicht annimmt, kann es trotzdem abschicken; es geht nach dem Lauf ab.

**Type:** task

**Blocked by:** None

**Status:** needs-info: Der Nutzer entscheidet, ob eine oder mehrere Nachrichten warten und ob Anhänge mitwarten.

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · Entscheidungen 15, 53

**Anforderungen:** A1

## Anlass

Markt- und Produktreview vom 25.12.2026: Claude nimmt im Lauf keine Nachricht an. Der Text bleibt im Feld, bis man nach dem Lauf selbst sendet. Die Seite nennt es seit dem 25.12.2026 „Entwurf für danach“.

## Abnahmekriterien

- [ ] Die Nachricht wartet am Rechner, ist im Chat zu sehen und lässt sich zurücknehmen.
  - Prüfung: review · Unit- und Komponententest · manual
- [ ] Sie geht nur nach einem erfolgreichen Ende ab und genau einmal, auch wenn die Handyseite geschlossen ist.
  - Prüfung: critical · Unit-Test · manual

## Comments
