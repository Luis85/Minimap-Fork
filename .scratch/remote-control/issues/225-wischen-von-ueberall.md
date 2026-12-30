---
stage: verify
---

# 225: Vor und Zurück gehen mit einem Wisch von überall

**What to build:** In der Homescreen-App führt ein Wisch nach rechts von jeder Stelle des Bildschirms zurück und ein Wisch nach links wieder vor, nicht nur vom äußersten Rand.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-028 · Verwandt: 201 (Wisch vom Rand), 224 (Chats durch langes Drücken ziehen), 131 bis 137 (Zielbild)

Plan: ersetzt die Annahme aus 201, dass der Wisch am Bildschirmrand beginnt

## Anlass

Der Nutzer am 26.12.2026, nachdem 201 am iPhone lief: „das wischen ist komisch, von ios bin ich gewohnt, dass ich egal von wo eine wischgeste machen kann um die jeweilige aktion auszuführen, hier ist es sehr beschränkt“.

**Nutzen:** Zurück geht mit dem Daumen dort, wo er gerade liegt, ohne zum Rand umzugreifen.

## Befund

**Belegt** (nur gelesen):

- Der Wisch gilt nur, wenn der Finger in den äußeren 24 px beginnt (`edgeAt` in `use-edge-swipe.ts`, Kommentar in 201). Das war eine Annahme von Feedback in 201, damit seitliches Rollen frei bleibt.
- Seitlich rollen können Codeblöcke und Tabellen in Nachrichten, Freigaben, die Bilder am Eingabefeld, das Terminal, die Mindmap und die Prüfkarte der Agenten.
- Der Griff beim Ordnen und Regler sind schon ausgenommen (`isGrip`), ebenso markierter Text und eine vergrößerte Seite.

## Abnahmekriterien

- [ ] Ein Wisch nach rechts führt von jeder Stelle des Inhalts zurück, ein Wisch nach links wieder vor, in Chat, Pull Request, Inbox und Einstellungen. Gibt es kein Ziel, geschieht nichts.
  - Prüfung: standard · Komponententest mit Beginn in der Mitte, dazu am iPhone · manual
- [ ] Beginnt der Finger auf etwas, das in diese Richtung noch seitlich rollen kann, rollt nur das. Erst ein neuer Wisch, der schon am Anschlag beginnt, wechselt die Ansicht. In der Mindmap und im Terminal gilt weiter nur der Rand.
  - Prüfung: critical · Komponententest mit Codeblock in der Mitte und am Anschlag, dazu am iPhone · manual
- [ ] Senkrechtes und schräges Rollen wechselt nie die Ansicht. Die Richtung entscheidet sich zu Beginn der Bewegung und bleibt dann.
  - Prüfung: critical · Unit-Test, dazu am iPhone · manual
- [ ] Text markieren, im Eingabefeld die Schreibmarke bewegen, Regler, der Griff beim Ordnen und das Ziehen nach langem Drücken (224) lösen keinen Wechsel aus.
  - Prüfung: critical · Komponententest, dazu am iPhone · manual
- [ ] Ein Wisch, der auf einem Knopf oder einer Zeile beginnt, löst diese nicht aus.
  - Prüfung: standard · Komponententest · manual
- [ ] Der Wisch vom Rand geht weiter wie in 201, auch über Codeblöcken. Zurückziehen bricht ab, und ein Wisch bewegt genau eine Ansicht.
  - Prüfung: standard · vorhandene Tests · manual
- [x] In Safari und auf Android bleibt es bei der Geste des Browsers.
  - Prüfung: standard · vorhandene Tests

## Comments

- 26.12.2026, Feedback: Annahme: Der Wisch wechselt weiter nicht zwischen den Reitern der unteren Leiste. Wie weit man in der Mitte wischen muss, ist am iPhone abzustimmen; dort darf es mehr sein als am Rand.
- 26.12.2026, Projektleitung: Angenommen, zusammen mit 224 und 133, weil beide Gesten dieselben Zeilen betreffen.
- 27.12.2026, Umsetzung: **Gebaut**, zusammen mit 133, örtlich auf `halt/133`. Mitten im Inhalt gilt der Wisch ab 104 px, ein schneller ab 48 px; am Rand bleiben 72 und 28 px. Er muss dort anderthalbmal so weit quer wie senkrecht gehen. Tabellen und Auszüge in Berichten zählen wie Mindmap und Terminal: Dort gilt nur der Rand. Die geänderte Erwartung aus 201: Ein Wisch mitten im Inhalt wechselt jetzt die Ansicht. Die Maße sind am iPhone abzustimmen.
- 27.12.2026, Umsetzung: Am Code von `81b2c7b844` geprüft (CI grün): Kriterien 7 belegt. Offen: 1–6: iPhone; Komponententests dazu gibt es.
