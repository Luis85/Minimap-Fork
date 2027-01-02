---
stage: verify
---

# 280: Backlog: Alter des Abgleichs klein im Kopf, Abgleichen und Idee als zwei Symbole

**What to build:** Die eigene Zeile zum Abgleich über der Liste entfällt. Ihr Alter steht klein und grau im Kopf des Backlogs unter dem Titel, der Knopf zum Abgleichen rechts neben dem Knopf für eine Idee. Beide Knöpfe zeigen nur ihr Symbol.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-088 · Verwandt: 31, 33, 135, 266, 279

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer: „die last sync row im backlog muss anders. Das soll in den titel, das sync icon neben das idea icon, nur icon kein text button. der text muted und klein im titel“

**Nutzen:** Die Liste beginnt eine Zeile höher, und Abgleichen ist auch erreichbar, wenn man weit nach unten gerollt hat.

## Befund

- `PullSync.vue` ist eine eigene, mindestens 44 px hohe Zeile am Anfang des Inhalts: links das Alter, rechts der Knopf. Sie rollt mit der Liste weg.
- Der Knopf zum Abgleichen hat schon nur ein Symbol. Der Knopf für eine neue Idee im Kopf (`PullList.vue`) zeigt dagegen Symbol und Wort.
- Der Kopf (`ScreenTop.vue`) hat unter dem Titel schon eine kleine graue Zeile. Dort stehen „Backlog“ und, wenn in anderen Projekten etwas wartet, der Hinweis darauf. Rechts sind höchstens zwei Aktionen vorgesehen; mit diesem Ticket sind beide belegt.
- Fehler beim Abgleich zeigt `SyncProblems.vue` getrennt davon über der Liste.

## Abnahmekriterien

- [x] Über der Liste steht keine Zeile zum Abgleich mehr. Das Alter steht klein und grau in der Zeile unter dem Titel und wird wie bisher von selbst älter.
  - Prüfung: standard · Komponententest · Nutzer
- [x] Rechts im Kopf stehen Abgleichen und Idee nebeneinander, beide nur als Symbol, gleich groß, mittig und je mindestens 44 px groß.
  - Prüfung: standard · Test im Browser bei 390 und 320 px · Nutzer
- [x] Beide Knöpfe haben für Vorleser weiterhin ihren Namen.
  - Prüfung: standard · Komponententest
- [x] Während des Abgleichs dreht sich das Symbol, und der Knopf nimmt keinen zweiten Tipp an. Ohne Verbindung sind beide Knöpfe gesperrt. Mit „Bewegung reduzieren“ dreht sich nichts.
  - Prüfung: standard · Komponententest
- [x] Der Kopf ist mit und ohne Alter, vor, während und nach dem Abgleich gleich hoch; Titel und Knöpfe bewegen sich nicht.
  - Prüfung: standard · Test im Browser · Nutzer
- [ ] Wird es eng, bleibt der Hinweis auf andere Projekte lesbar und das Alter wird zuerst gekürzt, auch bei 320 px und auf Englisch.
  - Prüfung: standard · Test im Browser mit langem Projektnamen · manual
- [ ] Fehler beim Abgleich und „noch nie abgeglichen“ stehen weiter lesbar über der Liste. Ist alles in Ordnung, bleibt dort kein leerer Platz.
  - Prüfung: standard · Komponententest

## Comments

- 27.12.2026, Feedback: Annahmen: „nur icon kein text button“ gilt auch für die Idee, denn nur dieser Knopf hat heute ein Wort. „Im Titel“ heißt die kleine graue Zeile unter dem Projektnamen. Fehler bleiben über der Liste, weil sie in den Kopf nicht passen.
- 27.12.2026, Feedback: Vorschlag: zusammen mit 279, beide ändern dieselbe Ansicht.
- 27.12.2026, Projektleitung: Freigegeben, zusammen mit 279 in einem Push. Die Annahmen gelten.
- 27.12.2026, Projektleitung: Vorgezogen: Der Nutzer will das neue Backlog vor dem Chatbaum. Gebaut von der Umsetzung direkt in #372, nach 313 und 312; Etappe 2 ist keine Bedingung mehr.
- 27.12.2026, Umsetzung: **Gebaut mit 279, 280 und 315, noch nicht gepusht** (`halt/372-279`), kommt nach 312. Im Browser bei 390 und 320 px gemessen: Beide Knöpfe 44 × 44 px, Kopf und Knöpfe bewegen sich vor, während und nach dem Abgleich nicht.
  - **Eine Folge, bitte ansehen:** Wartet in einem anderen Projekt etwas, ist unter 440 px kein Platz für beides. Dann steht der Hinweis ganz da, und das Alter fehlt, statt als „Abge…“ dazustehen. Unter 380 px weicht auch das Wort „Backlog“.
- 27.12.2026, Feedback: Durch das erweiterte Konzept (FB-118) kommt links neben Abgleichen und Idee ein dritter Knopf „Alles zuklappen“ dazu. Er gehört zu 317, weil es vorher nichts zuzuklappen gibt. Dieses Ticket bleibt gültig, nur der Platz im Kopf wird knapper.
- 28.12.2026, Umsetzung: Gepusht mit `aeea5bf88c`, `Entwurf grün` im Lauf 52185262537, die App läuft darauf. Offen: der enge Kopf auf Englisch bei 320 px ohne Bild, dazu die Fehlerzeile am Gerät.
