---
stage: verify
---

# 340: Der Mindmap-Knopf steht links neben „Senden“, „PR erstellen“ links davon

**What to build:** Im Eingabefeld eines Chats stehen rechts, von links nach rechts: „PR erstellen“, Mindmap, „Senden“. Links bleibt nur das Plus.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-126 · Verwandt: 307 (Mindmap-Knopf im Eingabefeld), 308 (Abzweigen in der Mindmap), 277 („PR erstellen“ nur bei Änderungen), 283 (Symbole im Eingabefeld)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 28.12.2026: „der minimap button im composer soll links vom senden button sein. Wenn der PR erstellen Button auftaucht soll er links vom Minimap Button sein“

**Nutzen:** Der Weg zur Mindmap liegt beim Daumen und bleibt an seiner Stelle, auch wenn „PR erstellen“ dazukommt.

## Befund

**Belegt** (nur gelesen):

- Heute steht der Knopf links neben dem Plus (Platz `beside` in `PhoneComposer.vue`), „PR erstellen“ rechts am Ende der Auswahl, direkt vor „Senden“.
- 307 hat ihn links gebaut, weil er rechts neben „Abzweigen“ in der Mindmap mit dessen Wort seine Lage gewechselt hätte. Direkt neben „Senden“ entfällt das: Alles andere steht dann links von ihm.
- Chat und Mindmap nutzen denselben Platz (`way`) für Hin- und Rückweg.

## Abnahmekriterien

- [x] Im Eingabefeld des Chats steht der Mindmap-Knopf direkt links neben „Senden“, in Ruhe und beim Schreiben. Steht dort „Unterbrechen“, gilt dasselbe.
  - Prüfung: review · Test im Browser, der misst · Nutzer
- [x] „PR erstellen“ erscheint links vom Mindmap-Knopf. Dabei bewegen sich Mindmap-Knopf und „Senden“ nicht.
  - Prüfung: standard · Test im Browser, der misst
- [x] Ohne Mindmap-Knopf steht „PR erstellen“ ohne Lücke neben „Senden“.
  - Prüfung: standard · Komponententest
- [x] In der Mindmap steht der Weg zurück zum Chat an derselben Stelle, „Abzweigen“ links davon.
  - Prüfung: standard · Test im Browser, der misst
- [x] Bei 320 und 390 Pixel passen alle Knöpfe nebeneinander, jedes Ziel ist mindestens 44 Pixel groß, und der Platzhalter bleibt lesbar.
  - Prüfung: critical · Test im Browser, der misst, Bilder mit und ohne beide Knöpfe
- [x] Vorleser und Tab-Taste folgen der sichtbaren Reihenfolge.
  - Prüfung: standard · Komponententest

## Comments

- 28.12.2026, Feedback: Annahmen: „Minimap Button“ meint den Mindmap-Knopf, wie in FB-111. Der Rückweg in der Mindmap zieht mit um, damit Hin und Zurück wie in 307 an einer Stelle liegen.
- 28.12.2026, Projektleitung: Freigegeben als Nachbesserung an 307, das heute ausgeliefert wurde. Geht im letzten Push vor dem Merge von #372 mit, wenn auch „Proben“ entfernt wird. Hält es den Merge auf, wartet es bis danach.
- 28.12.2026, Umsetzung: Gebaut. Im Browser gemessen bei 390 und 320 Pixel, deutsch und englisch, in Ruhe, beim Schreiben, bei laufender Session und in der Mindmap: Mindmap-Knopf und „Senden“ stehen mit und ohne „PR erstellen“ an derselben Stelle, jedes Ziel ist 44 Pixel groß, nichts ragt über den Rand. Dem Feld bleiben bei 320 Pixel mit allen Knöpfen 88 Pixel, „Nachricht“ passt. Bild `bilder/340-mindmap-vor-senden.png`. Eine Ausnahme: Ist in der Mindmap „Abzweigen“ gewählt, trägt der Sendeknopf dieses Wort und ist breiter; der Weg zurück rückt dann 63 Pixel nach links. Offen ist der Blick des Nutzers am iPhone.
