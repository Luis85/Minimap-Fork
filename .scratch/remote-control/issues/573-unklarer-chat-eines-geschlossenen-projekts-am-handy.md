# 573: Ein unklarer Chat eines geschlossenen Projekts steht auf dem Handy

**What to build:** Das Handy zeigt von einem Projekt, das am Rechner geschlossen ist, auch dann keinen beendeten Chat, wenn dessen letzter Auftrag unklar ist.

**Type:** bug

**Status:** ready-for-agent

## Befund

`visible` in `src/shared/remote/rows.ts` lässt einen beendeten Chat mit `unclear` zu, ohne zu fragen, ob sein Projekt offen ist. Bis der Nutzer ihn klärt, stehen darum Titel und erster Satz auf dem Handy. Der Verlauf kommt nicht mit.

Vorschlag der Prüfung: den Sonderfall nur bei offenem Projekt gelten lassen.

## Abnahmekriterien

- [ ] Ein beendeter, unklarer Chat eines geschlossenen Projekts steht nicht auf dem Handy, weder mit Titel noch mit erstem Satz.
  - Prüfung: critical · Unit-Test
- [ ] Bei offenem Projekt steht er weiter da und lässt sich dort klären.
  - Prüfung: critical · Unit-Test
- [ ] Am Rechner bleibt der unklare Auftrag sichtbar, auch wenn das Projekt inzwischen geschlossen war.
  - Prüfung: standard · Test

## Comments

- 2027-01-02, angelegt von der Inbox der Factories aus der Prüfung von Fork #30 auf 254c70ce22, Schwere P3. Stellen gelesen, den Ablauf nicht selbst nachgestellt. Bau erst nach dem Merge von Fork #30. Von den vier Befunden zuerst bauen.
