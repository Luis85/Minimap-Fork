---
stage: verify
---

# 306: Der Chat-Knopf führt zurück in den offenen Chat

**What to build:** Wer aus einem Chat kurz auf eine andere Seite wechselt, kommt mit dem Chat-Knopf in der unteren Leiste genau dorthin zurück. Ein weiterer Tipp auf den Knopf zeigt die Liste.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-109 · Verwandt: 131 („Weiter, wo du warst“ im Haus), 150 (Reiter ohne gewähltes Projekt), 201 (Leseposition), 222 und 271 (Reihenfolge der Leiste), 269, 276 (Wischen), 295

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer: „das chatfenster soll sich den letzten chat merken so dass ich kurz zu anderen seiten kann über den chat button wieder zurück in den aktiven chat“

**Nutzen:** Kurz ins Backlog oder in die Inbox schauen kostet nicht mehr den Weg über die Liste.

## Befund

**Belegt** (nur gelesen):

- Ein Tipp in der Leiste (`toTab` in `use-project-gate.ts`) öffnet immer die Liste des Reiters. Was dort offen war, geht verloren.
- Den zuletzt geöffneten Chat kennt die Seite schon (`use-last-place.ts`), nutzt ihn aber nur für „Weiter, wo du warst“ im Haus. Dort überschreibt ihn jeder später geöffnete Pull Request und jede Unterhaltung der Inbox; für den Chat-Knopf braucht es einen eigenen Stand.
- Ungesendeter Text liegt je Session bereit (`use-drafts.ts`). Die Leseposition hängt an der Stelle im Verlauf (`use-kept-scroll.ts`); ein neuer Weg in denselben Chat bekäme sie nicht von selbst.

## Abnahmekriterien

- [ ] Aus einem Chat auf eine andere Seite und mit dem Chat-Knopf zurück: Derselbe Chat steht da, mit angefangenem Text und an derselben Leseposition. Wer am Ende las, sieht die neuesten Nachrichten.
  - Prüfung: critical · Komponententest · Nutzer
- [x] Das gilt auch, wenn man dazwischen einen Pull Request oder eine Unterhaltung geöffnet hat.
  - Prüfung: standard · Komponententest
- [ ] Steht ein Chat offen, führt ein Tipp auf den Chat-Knopf zur Liste.
  - Prüfung: standard · Komponententest · Nutzer
- [x] Wer den Chat mit „Zurück“ verlassen hat, landet mit dem Chat-Knopf auf der Liste, bis er wieder einen öffnet.
  - Prüfung: standard · Komponententest
- [x] „Zurück“ und das Wischen führen aus dem wieder geöffneten Chat zur Liste, nicht im Kreis zwischen den Seiten.
  - Prüfung: critical · Komponententest
- [x] Wurde der Chat archiviert, gelöscht oder sein Projekt geschlossen, zeigt der Knopf ohne Fehler die Liste. Nach dem Wechsel in ein anderes Projekt führt er nie in einen Chat des vorigen.
  - Prüfung: critical · Komponententest je Fall
- [x] Die Zahl am Chat-Knopf bleibt, und eine Benachrichtigung öffnet weiter ihren eigenen Chat.
  - Prüfung: standard · vorhandene Tests
- [x] Nach dem Entkoppeln ist nichts davon mehr am Gerät gespeichert.
  - Prüfung: critical · Unit-Test

## Comments

- 27.12.2026, Feedback: Annahmen: Der zweite Tipp zur Liste ist mein Vorschlag, sonst wäre sie nur über „Zurück“ zu erreichen. Gemerkt wird, solange die App offen ist; nach einem Neustart hilft weiter „Weiter, wo du warst“ (131). Backlog und Inbox bleiben, wie sie sind; der Nutzer nannte nur den Chat.
- 27.12.2026, Projektleitung: Freigegeben, nach dem kleinen Paket aus 287, 284, 293 und 299 und vor 288, als eigener Push. Der zweite Tipp zur Liste ist richtig, so kennt man es von iOS. Ist der Rechner gerade am Starten, gilt 154: Der gemerkte Chat zählt dann nicht als gelöscht.
- 27.12.2026, Umsetzung: Auf #372 mit `2739db6ee6`, CI-Lauf 52175858849 grün. Belegt in `LastChat.test.ts`, der Rest in vorhandenen Tests. Kriterium 1 und 3 sind im Komponententest belegt und bleiben offen, bis der Nutzer sie am iPhone gesehen hat.
