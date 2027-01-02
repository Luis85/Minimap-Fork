# 231: Das Eingabefeld wirkt ruhiger, seine Knöpfe stehen in runden Flächen

**What to build:** Das Eingabefeld bekommt die Gestaltung, die der Nutzer aus einer anderen App kennt: in Ruhe eine schlanke Kapsel, beim Schreiben ein breiterer Kasten, jeder Knopf in einer eigenen runden Fläche.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-035 · Verwandt: 134 (Eingabefeld nach dem Zielbild), 219 (Öffnen ohne Springen), 212 („PR erstellen“), 232 (Navigation)

Plan: ändert das Zielbild (#386), Abschnitt „Eingabefeld“ im Design-System

## Anlass

Der Nutzer am 26.12.2026 zu zwei Bildschirmfotos einer anderen App: „Ich würde auch gerne nochmal etwas redesign vornehmen. Mir gefällt die art des composers auf den screenshots sehr gut.“

**Nutzen:** Das meistbenutzte Element der Seite ist ruhiger und schneller zu erfassen.

## Vorbild

Gemessen an den Bildern, umgerechnet auf 390 Punkte Breite:

| | Vorbild | Minimap heute |
| --- | --- | --- |
| In Ruhe | Kapsel, etwa 55 hoch, 16 Abstand zum Rand | Kapsel, etwa 55 hoch, 12 Abstand |
| Beim Schreiben | Kasten, etwa 102 hoch, 8 Abstand zum Rand: Er wird breiter | etwa 103 hoch, 12 Abstand |
| Rahmen | sehr feine, dunkle Linie, auch beim Schreiben | beim Schreiben kräftig hellblau |
| Knöpfe | jeder in einer gefüllten runden Fläche von etwa 36 | nur „Senden“ hat eine Fläche |
| Modell und Aufwand | zusammen in einer Kapsel neben dem Plus, beim Schreiben | Berechtigung als Zeichen mit Wort |

Das Mikrofon des Vorbilds gehört nicht dazu; Diktieren bietet die Tastatur.

## Abnahmekriterien

- [x] Vor dem Bau sieht der Nutzer am Handy einen Entwurf in Ruhe, beim Schreiben, mit Text, mit Bild und im Lauf und stimmt zu.
  - Prüfung: review · Clickdummy · Nutzer
- [ ] In Ruhe und beim Schreiben entsprechen Form, Abstände, Rahmen und runde Flächen dem angenommenen Entwurf.
  - Prüfung: review · Bilder bei 390 und 320 px · Nutzer
- [x] Die sichtbare Fläche eines Knopfs darf kleiner sein, sein Ziel misst mindestens 44 px, und Ziele überlappen nicht.
  - Prüfung: critical · Test im Browser, der misst
- [ ] Wo der Fokus steht, bleibt mit angeschlossener Tastatur deutlich zu sehen, auch ohne den hellblauen Rahmen beim Tippen.
  - Prüfung: critical · Komponententest und Bilder
- [ ] Der Wechsel zwischen Ruhe und Schreiben ist eine Bewegung mit der Tastatur und verschiebt den Kopf nicht (219).
  - Prüfung: critical · Test im Browser, dazu am iPhone · manual
- [x] Alle Eigenschaften aus 134 bleiben: Entwurf je Stelle, Warteschlange, ein Platz für Senden und Unterbrechen, Einklappen, Anhänge, „PR erstellen“. Die Berechtigung bleibt beim Schreiben sichtbar.
  - Prüfung: critical · vorhandene Tests
- [ ] Design-System und Styleguide im Zielbild nennen die neue Gestaltung.
  - Prüfung: review · Durchsicht

## Comments

- 26.12.2026, Feedback: Annahmen: Es geht um Form, Flächen und Abstände. Die Farben von Minimap bleiben. Die Bilder liegen nicht im Repository, weil sie Chatinhalte einer anderen App zeigen.
- 26.12.2026, Projektleitung: Angenommen. Zuerst ein gemeinsamer Clickdummy mit 232, aus dem der Nutzer am Handy wählt. Gebaut wird mit 134.
- 26.12.2026, Umsetzung: Der gemeinsame [Clickdummy](../prototype/luftig/README.md) liegt bereit, am Handy unter https://claude.ai/artifact/Q7hEiPRSbc1MrPCDZuTBfC (nur mit dem Claude-Konto des Nutzers zu öffnen). Gemessen in Chromium bei 390 und 320 px: Ziele mindestens 44 px, keines überlappt, die Navigation ist mit 56 px so hoch wie heute (57).
- 26.12.2026, Projektleitung: Der Nutzer hat am Clickdummy A gewählt (feine Linie). Bauen mit 134.
- 27.12.2026, Projektleitung: **Entschieden.** Der Nutzer hat den Clickdummy am iPhone in Remote Control geöffnet und gewählt: Feld **a**, mit feiner Linie. Das ersetzt die Wahl vom 26.12.2026, die er nur nach der Beschreibung traf. Bauen mit 134.
- 27.12.2026, Umsetzung: Örtlich gebaut, noch nicht gepusht, die CI ist nicht gelaufen; Kriterien hake ich danach an. Feld nach Entwurf a. Gemessen in Chromium bei 390, 320 und 844 px: in Ruhe 358 × 56, beim Schreiben 374 × 100, alle Ziele mindestens 44 px, keines überlappt. Der deutliche Rahmen erscheint nur nach der Tab-Taste. Am iPhone nicht geprüft. **An die Projektleitung:** Design-System und Styleguide im Zielbild liegen in #386, dort habe ich nichts geändert.
- 27.12.2026, Umsetzung: Am Code von `81b2c7b844` geprüft (CI grün): Kriterien 1, 3, 6 belegt. Offen: 7: Design-System und Styleguide nachziehen. 2, 4, 5: Bilder und iPhone.
