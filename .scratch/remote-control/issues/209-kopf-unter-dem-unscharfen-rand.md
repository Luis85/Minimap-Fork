---
stage: verify
---

# 209: Kopf der installierten App steht unter dem unscharfen Rand von iOS

**What to build:** In der installierten App auf dem iPhone sitzt der Kopf etwas zu hoch und liegt im unscharfen Bereich, den iOS unter der Statusleiste zeichnet.

**Type:** bug

**Status:** ready-for-agent

Meldung: FB-012 · Verwandt: 39 (Kopf am iPhone ganz sichtbar), 50 (Titelleiste direkt unter der Statusleiste), 74 (Rahmen der Handyseite)

## Was passiert

In der installierten App auf dem iPhone sitzt der Kopf etwas zu hoch und liegt im unscharfen Bereich, den iOS unter der Statusleiste zeichnet.

Vom Nutzer am 26.12.2026: „der header in der installierten webapp ist noch einen tick tu hoch, er ist im blurring bereich von ios“

## Was passieren sollte

Titel und Knöpfe im Kopf sind ganz scharf und beginnen knapp unter dem unscharfen Bereich, ohne auffällige Lücke.

**Nutzen:** Titel, Status und „Zurück“ sind gut lesbar, und die App wirkt wie eine echte iOS-App.

## Schritte zum Nachstellen

1. Remote Control auf dem iPhone zum Homescreen hinzufügen und von dort öffnen.
2. Im Hochformat die Liste der Chats und einen offenen Chat ansehen.
3. Der obere Teil des Kopfs liegt im unscharfen Bereich.

## Ursache

**Belegt (im Code gelesen, Stand `9aed7895ed`):**

- Den Platz oben bestimmt `PhoneFrame.vue:62` als größeren Wert aus `env(safe-area-inset-top)` und `--least-top`. Letzteres berechnet `leastTop()` in `src/renderer/src/phone/frame/status-bar.ts`.
- Beginnt die Seite nach dieser Rechnung schon unter der Statusleiste, bleiben nur 16 px frei (`FADE`). Nimmt sie den ganzen Bildschirm ein, gilt ein fester Wert je Bildschirmhöhe (`BARS`), sonst 62 px.
- Die Werte sind am echten iPhone nie bestätigt: In 39 und 50 ist genau dieses Kriterium offen.
- Vorgeschichte: Mit mindestens 32 beziehungsweise 62 px meldete der Nutzer am 25.12.2026 „etwas zu weit unten“; danach kamen die heutigen Werte mit 50.

**Gerät des Nutzers:** iPhone 14 mit iOS 27.2 (Angabe des Nutzers). Das Modell hat 390 × 844 Punkte.

**Folgt aus dem Code für dieses Gerät**, wenn iOS selbst keinen größeren Rand meldet:

- Ist die Seite höher als 812 px, gilt `BARS[844]`: 47 px bleiben frei. Das ist nur die Höhe der Statusleiste; für einen unscharfen Bereich darunter ist nichts eingerechnet.
- Sonst gilt `FADE`: 16 px unter dem Anfang der Seite.

**Gemessen an einem Bildschirmfoto des Nutzers** (26.12.2026, offener Chat vom Homescreen, umgerechnet auf 390 × 844 Punkte, vom oberen Bildschirmrand):

| Was | Punkte |
| --- | --- |
| Erste Titelzeile, noch unscharf | 69 bis 80 |
| Zweite Titelzeile, scharf | ab 89 |
| Oberkante der Knöpfe, abgeblendet | 72 |
| Ende des unscharfen Bereichs | zwischen 80 und 89 |

**Folgerung:** Der Kopf beginnt rechnerisch bei etwa 63 Punkten, aus der Mitte der Knöpfe und der Höhe des Titels geschätzt. Das entspricht 47 Punkten Statusleiste und 16 Punkten `FADE`, nicht dem Fall `BARS[844]`. `FADE` ist also für iOS 27.2 zu klein. Damit der Titel erst unter dem unscharfen Bereich beginnt, fehlen grob 12 bis 20 Punkte.

**Nicht belegt:** `innerHeight` und `env(safe-area-inset-top)` sind am Gerät nicht ausgelesen. Ob andere Modelle und iOS-Versionen einen gleich hohen Bereich haben, ist offen.

## Abnahmekriterien

- [x] Ein Test mit den Maßen des betroffenen iPhones (Seite beginnt unter der Statusleiste, Bildschirm 844) stellt den Fehler nach und besteht nach der Korrektur.
  - Prüfung: standard · Unit-Test `status-bar.node.test.ts` · manual
- [ ] Am iPhone des Nutzers liegen Titel, Status und Knöpfe vom Homescreen aus vollständig unter dem unscharfen Bereich, in der Liste, im Chat mit ein- und zweizeiligem Titel und in den Einstellungen.
  - Prüfung: review · am Gerät · Nutzer
- [ ] Zwischen unscharfem Bereich und Kopf bleibt keine auffällige Lücke; der Nutzer bestätigt, dass er nicht wieder zu weit unten sitzt.
  - Prüfung: review · am Gerät · Nutzer
- [ ] Beim Öffnen und Schließen der Tastatur und beim Rollen bleibt der Kopf an seiner Stelle.
  - Prüfung: standard · Komponententest, dazu am iPhone · manual
- [x] In Safari, im Querformat, auf dem iPad, auf iPhones mit Home-Taste und auf Android ändert sich nichts.
  - Prüfung: standard · Unit-Test je Fall · manual

## Comments

- 26.12.2026, Feedback: Der Nutzer nannte iPhone 14 und iOS 27.2. Annahmen: gemeint ist das Grundmodell, nicht Plus oder Pro, und das Hochformat ohne offene Tastatur.
- 26.12.2026, Feedback: Maße aus dem Bildschirmfoto ergänzt. Das Bild selbst liegt nicht im Repository, weil es Chatinhalte zeigt.
- 26.12.2026, Projektleitung: angenommen, nach 130 als kleinster Punkt zuerst. Am Gerät bestätigt es der Nutzer.
- 26.12.2026, Umsetzung: Auf iPhones mit Kamera im Bildschirm bleiben jetzt 28 statt 16 Punkte frei, wenn die Seite unter der Statusleiste beginnt (`status-bar.ts`). Nach den Maßen vom Bildschirmfoto beginnt die erste Titelzeile damit bei etwa 81 statt 69 Punkten und die Knöpfe bei 84. Der Wert liegt zwischen 16 (zu hoch) und 32 (am 25.12. „etwas zu weit unten“); genau trifft es erst der Blick am Gerät. iPad, Querformat, Home-Taste und der Fall, dass die Seite den ganzen Bildschirm einnimmt, sind unverändert.
- 26.12.2026, Umsetzung: `Entwurf grün` auf `1d81957885` ([Lauf 51987757849](https://github.com/MichaelKayos/Minimap/actions/runs/51987757849)). Offen sind die drei Punkte, die nur am iPhone zu sehen sind.
