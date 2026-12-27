---
stage: verify
---

# 244: Eine neue Nachricht überholt die wartende, und die bleibt hängen

**What to build:** Nachrichten vom Handy gehen immer in der Reihenfolge ab, in der sie geschrieben wurden. Hält die Warteschlange an, steht da, warum und was zu tun ist.

**Type:** bug

**Status:** ready-for-agent

Meldung: FB-048 · Verwandt: 64 (Nachricht nach dem Lauf), 217 (Statuszeile nach dem Senden), 121 (App-Update wartet auf Nachrichten), 134 (Eingabefeld nach dem Zielbild), 245 (Status bei wartender Nachricht)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Was passiert

Der Nutzer am 27.12.2026: „Ich hattte ausserdem den fall, dass eine nachricht eingequeued war, es stand continue als knopf darunter, ich habe in der gleichen zeit eine neue nachricht geschrieben, der agent war fertig, hat die erste nachricht ignoriert und direkt die neue angenommen, die nachricht hing dann dort und ich hatte keinen blassen schimmer“

## Was passieren sollte

Die wartende Nachricht geht zuerst ab, die neue danach. Keine bleibt unbemerkt liegen. Muss der Nutzer etwas tun, sagt die Seite in einem Satz, was und warum.

## Schritte zum Nachstellen

Aus dem Code abgeleitet, nicht in der App nachgestellt:

1. Am Handy in einem Chat mit Claude eine Nachricht schreiben, während der Agent arbeitet. Sie steht als „Wartet“ da.
2. Im selben Lauf eine Freigabe ablehnen oder den Lauf unterbrechen. Unter der Nachricht steht „Pausiert“ mit „Fortsetzen“.
3. Warten, bis der Agent fertig ist, und eine zweite Nachricht senden.
4. Die zweite beginnt sofort. Die erste bleibt mit „Fortsetzen“ stehen, auch wenn der neue Lauf fertig ist.

## Ursache

**Belegt** (Code gelesen):

- `send` in `src/main/remote-control/native-chat.ts` fragt bei einem freien Chat nicht, ob schon etwas wartet, und startet die neue Nachricht sofort.
- Eine pausierte Warteschlange hat kein `after`. `follow` in `waiting-messages.ts` kehrt dann sofort zurück: Auch ein erfolgreicher neuer Lauf setzt sie nicht fort.
- Im laufenden Auftrag ist es anders: Dort reiht `add` die neue Nachricht hinten an und setzt die pausierte fort. Dieselbe Handlung wirkt also verschieden, je nachdem, ob der Agent gerade noch arbeitet oder eben fertig wurde.
- Die Seite nennt nur „Pausiert“ und „Fortsetzen“ (`WaitingMessages.vue`), keinen Grund.
- Pausiert wird nach Abbruch, Fehler, einer abgelehnten oder ungeklärten Freigabe im Lauf und wenn die Übergabe scheitert.
- Eine pausierte Nachricht zählt als wartend (`any`) und wird der App als solche gemeldet (121). Eine vergessene hält damit vermutlich auch das selbsttätige Update auf.

**Offen:** Warum die Nachricht des Nutzers pausierte, ist nicht belegt. Von 234 gespeicherten Läufen enthalten 3 eine abgelehnte oder ungeklärte Freigabe, 8 endeten mit Fehler oder Verbindungsabbruch.

## Abnahmekriterien

- [x] Wartet schon etwas, reiht sich eine neue Nachricht immer dahinter ein, ob der Agent arbeitet, gerade fertig wird oder frei ist. Der Verlauf zeigt am Ende dieselbe Reihenfolge wie das Schreiben.
  - Prüfung: critical · Unit-Test je Fall, auch im Moment des Laufendes
- [x] Sendet der Nutzer bei pausierter Warteschlange und freiem Chat eine neue Nachricht, geht die Warteschlange weiter, die älteste zuerst, wie es im laufenden Auftrag schon ist.
  - Prüfung: critical · Unit-Test
- [x] Ausnahme: Ist bei der ersten offen, ob sie ankam, geht sie nicht von selbst noch einmal. Die neue Nachricht geht dann auch nicht unbemerkt vorbei; die Seite fragt, ob die erste noch einmal gesendet oder zurückgenommen werden soll.
  - Prüfung: critical · Unit-Test
- [x] Jede Nachricht geht genau einmal ab, auch bei Doppeltipp, Neuladen und gleichzeitigem „Fortsetzen“ und Senden.
  - Prüfung: critical · Unit-Test
- [x] Weckungen (138, 139) überholen eine wartende Nachricht des Nutzers nicht und lassen sie nicht hängen.
  - Prüfung: critical · Unit-Test
- [ ] Bei „Pausiert“ steht der Grund in einem Satz, etwa „Angehalten, weil du eine Freigabe abgelehnt hast“, und der Knopf sagt, was er tut, etwa „Jetzt senden“. Deutsch und Englisch.
  - Prüfung: standard · Komponententest je Grund · Nutzer
- [x] Der Hinweis ist auch zu sehen, wenn der Nutzer weiter oben liest oder der Verlauf danach wächst.
  - Prüfung: standard · Test im Browser

## Comments

- 27.12.2026, Feedback: Annahme: Eine neue Nachricht heißt „weiter“. Wer das nicht will, nimmt die wartende zurück. Das folgt dem heutigen Verhalten im laufenden Auftrag.
- 27.12.2026, Projektleitung: Angenommen, zusammen mit 245 direkt nach 143 und vor 241: Eine Nachricht des Nutzers darf nicht liegen bleiben, und eine vergessene hält womöglich die Updates auf. Die Annahme gilt: Eine neue Nachricht heißt „weiter“, die älteste geht zuerst.
- 27.12.2026, Umsetzung: Gebaut.
  - **Reihenfolge:** Wartet schon etwas, stellt sich jede neue Nachricht dahinter an. Eine angehaltene Warteschlange geht damit weiter, die älteste zuerst.
  - **Offener Ausgang:** Über dem Eingabefeld steht „Offen, ob deine Nachricht ankam.“ mit „Zurücknehmen“ und „Noch einmal senden“. Danach gehen auch die übrigen weiter.
  - **Dabei gefunden und behoben:** Blieb offen, ob ein Auftrag ankam, verschwand ein gewöhnlicher Chat vom Handy, samt allem, was darin noch wartete. Er bleibt jetzt stehen.
  - **Genau einmal:** Der Rechner merkt sich, was schon in der Warteschlange stand. Dieselbe Nachricht noch einmal geschickt, geht nicht doppelt ab.
  - **Grund:** steht zwischen Verlauf und Eingabefeld, nicht im Verlauf. Im Browser bei 390 und 320 px gemessen: Er bleibt beim Rollen und beim Wachsen des Verlaufs an derselben Stelle. Einen eigenen E2E-Fall gibt es dafür nicht.
  - **Läuft der Auftrag noch**, heißt der Knopf „Nach dem Auftrag senden“ statt „Jetzt senden“.
  - **Weiter offen:** Warum die Nachricht des Nutzers angehalten wurde, ist nicht belegt. Künftig nennt die Seite den Grund.
- 27.12.2026, Umsetzung: `Entwurf grün` auf `f055a72546` (https://github.com/MichaelKayos/Minimap/actions/runs/52039077735). Offen: Der Nutzer liest die Gründe noch nicht am iPhone. Der sichtbare Hinweis ist im Browser gemessen, ohne eigenen E2E-Fall.
