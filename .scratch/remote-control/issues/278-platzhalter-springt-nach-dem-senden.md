---
stage: verify
---

# 278: Nach dem Senden springt der Platzhalter im Eingabefeld nicht mehr ins Bild

**What to build:** Nach dem Senden steht der Platzhalter ruhig an seinem Platz in der Kapsel. Wechselt er zum Text für die nächste Nachricht im Lauf, bewegt sich dabei nichts.

**Type:** bug

**Status:** ready-for-agent

Meldung: FB-086 · Verwandt: 202, 217, 219, 231, 263

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Was passiert

Der Nutzer, am iPhone 14 mit iOS 27.2, vom Homescreen: „wenn ich im composer eine nachricht verschickt habe und der text im composer zur follow up wechselt, springt der text ins bild“.

Annahme: Gemeint ist der graue Platzhalter, nicht die gesendete Nachricht im Verlauf.

## Was passieren sollte

Die Kapsel schließt sich mit der Tastatur in einer Bewegung. Der Platzhalter ist danach einfach da, höchstens weich eingeblendet, und wechselt seinen Wortlaut an derselben Stelle.

## Schritte zum Nachstellen

1. Am iPhone einen Chat öffnen, in dem gerade nichts läuft.
2. Eine Nachricht tippen und senden.
3. Das Eingabefeld beobachten, bis dort der Text für die nächste Nachricht im Lauf steht.

## Ursache

**Belegt** (Code gelesen, nicht am Gerät gemessen):

- `SessionDock.vue` zeigt das Feld ab dem Senden leer. Der Platzhalter steht also sofort da, noch während die Kapsel sich schließt.
- `use-growth.ts` lässt die Textzeile dabei 250 ms lang von ihrer Lage im Kasten in die Kapsel gleiten. Für getippten Text ist das richtig; hier gleitet der eben erst erschienene Platzhalter mit.
- `ComposeDock.vue` wechselt den Platzhalter von `placeholder` zu `followUp`, sobald der Chat läuft. Der Wechsel hat keinen Übergang und richtet sich nicht nach der Bewegung; er kann mitten hineinfallen.

**Vermutet:** Der sichtbare Sprung ist das Zusammentreffen dieser drei Punkte. Möglich ist auch, dass iOS den Platzhalter während der Bewegung anders zeichnet als der Browser am Rechner.

## Abnahmekriterien

- [ ] Vor der Korrektur ist der Sprung nachgestellt: je Bild die Lage der Textzeile, der Wortlaut des Platzhalters und die Höhe des Felds, vom Senden bis 500 ms nach dem Wechsel. Zeigt der Browser ihn nicht, folgt eine Probe am iPhone. Das Ergebnis steht in den Comments.
  - Prüfung: review · Messung in Chromium und WebKit, sonst am Gerät · Nutzer
- [ ] Nach dem Senden erscheint der Platzhalter an seinem Endplatz in der Kapsel. In keinem Bild, in dem er zu sehen ist, liegt er mehr als 1 px daneben, gemessen gegen die Kapsel.
  - Prüfung: standard · Test im Browser bei 390 und 320 px · Nutzer
- [ ] Der Wechsel zum Text für die nächste Nachricht ändert weder Höhe noch Lage von Feld, Zeile und Knöpfen um mehr als 1 px, auch wenn er in das Schließen der Tastatur fällt.
  - Prüfung: standard · Test im Browser, Wechsel während und nach der Bewegung · Nutzer
- [x] Dasselbe gilt nach einer mehrzeiligen Nachricht, nach einer Nachricht mit Anhang und für die erste Nachricht eines neuen Chats.
  - Prüfung: standard · Test im Browser · manual
- [x] Unverändert: Beim Antippen und beim Schließen mit stehendem Text wächst und schrumpft das Feld in einer Bewegung, und der getippte Text gleitet mit (219, 231).
  - Prüfung: standard · vorhandene Tests · manual
- [x] Scheitert das Senden, steht der Text wieder da (202). Mit „Bewegung reduzieren“ gibt es kein Einblenden.
  - Prüfung: standard · Komponententest · manual

## Comments

- 27.12.2026, Feedback: Naheliegend wäre, die Textzeile beim Schließen nur gleiten zu lassen, wenn noch Text darin steht, und den Platzhalter sonst am Endplatz einzublenden. Das ist ein Vorschlag; die Messung entscheidet.
- 27.12.2026, Projektleitung: Freigegeben, mit 274 und 275, nach 153. Erst messen, dann korrigieren; zeigt der Browser den Sprung nicht, bitte in `umsetzung.md` melden, dann frage ich den Nutzer nach einer Probe.
- 27.12.2026, Umsetzung: Nachgestellt in Chromium und WebKit bei 390 und 320 Pixel, je Bild gemessen. Vorher lag der Platzhalter in den ersten 10 bis 11 Bildern (rund 150 ms) bis zu 44 Pixel neben seinem Platz.
  - **Zweite Ursache, erst durch die Messung gefunden:** Das Feld ging beim Senden zu, für ein bis drei Millisekunden wieder auf und noch einmal zu, weil der Text erst nach dem Ende des Sendens aus dem Entwurf fiel. Die zweite Bewegung maß mitten in der ersten; die Höhe blieb deshalb bei 100 Pixel stehen (mehrzeilig 172 und 220) und sprang am Ende auf 56.
  - Jetzt schließt sich das Feld in einer Bewegung, der Platzhalter erscheint an seinem Platz und wird weich eingeblendet. Gemessen: 0 Pixel daneben, kurz und mehrzeilig, mit Anhang und nach der ersten Nachricht eines neuen Chats; Wechsel des Wortlauts nach 60, 150 und 450 ms. Fällt er in die Bewegung, läuft nur sie weiter (0,4 bis 0,6 Pixel je Bild).
  - Auch ein Tipp neben das leere Feld blendet den Platzhalter jetzt ein, statt ihn gleiten zu lassen.
- 27.12.2026, Umsetzung: CI von `a915f23496` ist grün (Lauf 52123978025, `Entwurf grün`). Die Messung zu den ersten drei Kriterien steht oben; sie bleiben offen, bis der Nutzer es am iPhone gesehen hat.
