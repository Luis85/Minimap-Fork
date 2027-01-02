---
stage: verify
---

# 342: Die Knöpfe über dem Backlog sehen aus wie die über den Chats

**What to build:** Ansicht, Sortierung, „Braucht dich“ und Stufe über dem Backlog haben Größe, Abstände und Zeichen wie die Knöpfe über der Chatübersicht. Passen sie nicht nebeneinander, läuft die Reihe aus dem Bild und lässt sich seitlich schieben.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-128 · Verwandt: 317 (Knöpfe über der Liste), 325 (Ansicht „Features“), 332 (Chats nach Sessions oder Agenten), 341 (Wechsel über den Reiter)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 28.12.2026: „Die filter tabs in der backlog view müssen gleich sein wie in der chaz übersicht, ihnen fehlt ein icon und sie sind sehr gestaucht. Es ist nicht schlimm wenn die navbar pills aus der view laufen, dafür ist sie da“

**Nutzen:** Die Knöpfe sind leichter zu lesen und zu treffen, und beide Listen bedienen sich gleich.

## Befund

**Belegt** (nur gelesen):

- Beide Seiten nutzen denselben Baustein (`FilterChip.vue`). Das Backlog setzt ihn auf „schmal“ (`tight`): kleinere Schrift (14 statt 15 px), halber Innenabstand (8 statt 16 px), dazu engere Lücken in `ListBar.vue`.
- Der Grund ist ein Kriterium aus 317: Alle Knöpfe sollten bei 390 Pixel nebeneinander passen. Der Nutzer nimmt es hiermit zurück.
- In der Chatübersicht hat jede Auswahl vorn ein Zeichen, im Backlog keine. Den Platz dafür hat der Baustein schon.
- Das Backlog kürzt die Namen der Sortierung („Aktivität“), die Chatübersicht schreibt sie aus.
- Ob ein Wisch eine Reihe schiebt oder zurückführt, entscheidet schon `pan.ts` für alles, was seitlich rollt.

## Abnahmekriterien

- [x] Höhe, Schrift, Innenabstand, Lücken und Rand der Knöpfe sind im Backlog und in der Chatübersicht gleich, in „Arbeit“ und in „Features“. Die schmale Form gibt es nicht mehr.
  - Prüfung: review · Test im Browser, der misst, Bilder beider Seiten nebeneinander · Nutzer
- [x] Jeder Knopf hat vorn ein Zeichen: Ansicht, Sortierung, „Braucht dich“ und Stufe. Die Sortierung hat dasselbe wie in der Chatübersicht, „Features“ dasselbe wie der Reiter in 341.
  - Prüfung: review · Komponententest, Bilder hell und dunkel · Nutzer
- [x] Die Sortierung steht mit ihrem ganzen Namen im Knopf. Kein Wort ist abgeschnitten oder umbrochen.
  - Prüfung: standard · Komponententest
- [x] Reicht die Breite nicht, lässt sich die Reihe seitlich schieben, bis der letzte Knopf ganz zu sehen ist. Die Seite selbst schiebt sich nicht mit.
  - Prüfung: critical · Test im Browser bei 320 und 390 Pixel · Nutzer
- [x] Ein Wisch auf der Reihe schiebt sie und löst nicht „Zurück“ aus, solange es in dieser Richtung noch etwas zu schieben gibt.
  - Prüfung: standard · Test im Browser · Nutzer
- [x] Nach einer Auswahl bleibt die Reihe an ihrer Stelle, und der gewählte Knopf ist zu sehen.
  - Prüfung: standard · Test im Browser
- [x] Chatübersicht und Inbox sehen aus wie vorher.
  - Prüfung: standard · Bildvergleich

## Comments

- 28.12.2026, Feedback: Ersetzt das Kriterium aus 317, nach dem alle Knöpfe bei 390 Pixel nebeneinander passen. Annahme: Mit „navbar pills“ sind diese Knöpfe über der Liste gemeint, nicht die untere Leiste.
- 28.12.2026, Projektleitung: Freigegeben als Befund aus der Abnahme des Backlogs, die vor dem Merge von #372 nötig ist. Geht mit 340 im letzten Push mit; wird es zu groß, kommt es direkt nach dem Merge. „Features“ bekommt hier schon das Zeichen Geschenk, der Wechsel über den Reiter (341) kommt später.
- 28.12.2026, Umsetzung: Gebaut. Gemessen: 44 Pixel hoch, Schrift 15 Pixel, Innenabstand und Lücken wie in der Chatübersicht, in „Arbeit“ und „Features“. Ein Fingerzug schiebt die Reihe bis zum letzten Knopf und zurück, die Seite steht, und die Ansicht wechselt nicht. Nach einer Auswahl bleibt die Reihe stehen; nur ein halb verdeckter Knopf rückt ganz ins Bild. Chatübersicht und Inbox sind gegenüber einem Stand von vorher im Bild gleich, bis auf die Reihenfolge der unteren Leiste aus 334. Bilder nur dunkel: Die Handyseite hat kein helles Schema. Bild `bilder/342-knoepfe-im-backlog.png`. Offen ist der Blick des Nutzers am iPhone.
