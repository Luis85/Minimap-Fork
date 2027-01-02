# 576: Ein Doppelklick gilt im PR-Formular nicht als zweite Bestätigung

**What to build:** Wer aus Gewohnheit doppelt klickt, überschreibt damit keinen unlesbaren Entwurf.

**Type:** bug

**Status:** ready-for-agent

## Befund

`src/renderer/src/stores/pr-prompt-queue.ts`, `savePrompt`: Nach der Warnung repariert der nächste Klick mit leerer Basis. Der zweite Klick eines Doppelklicks kann schon als diese Bestätigung zählen.

Vorschlag der Prüfung: die Bestätigung erst annehmen, wenn die Warnung etwa eine Sekunde zu sehen war.

## Abnahmekriterien

- [ ] Ein Doppelklick zeigt die Warnung und ändert nichts an der Datei.
  - Prüfung: critical · Unit-Test mit gestellter Uhr
- [ ] Ein bewusster zweiter Klick danach wirkt wie bisher, auch mit der Tastatur.
  - Prüfung: standard · Komponententest

## Comments

- 2027-01-02, angelegt von der Inbox der Factories aus der Prüfung von Fork #30 auf 254c70ce22, Schwere P3. Stellen gelesen, den Ablauf nicht selbst nachgestellt. Bau erst nach dem Merge von Fork #30.
