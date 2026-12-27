---
stage: verify
---

# 267: Die Zeichen rechts im Eingabefeld sitzen nicht mittig

**What to build:** „PR erstellen“ und „Senden“ stehen im Eingabefeld auf einer Linie, ihre Zeichen genau in der Mitte ihrer runden Fläche und gleich groß.

**Type:** bug

**Status:** ready-for-agent

Meldung: FB-077 · Verwandt: 231 (Eingabefeld als Kapsel und Kasten), 212 (Knopf „PR erstellen“)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Was passiert

Der Nutzer am 27.12.2026: „Die button icons rechts im composer sehen nicht richtig aligned aus“

## Was passieren sollte

Alle Knöpfe im Eingabefeld wirken wie aus einem Guss: gleiche Höhe, gleiche Größe der Zeichen, jedes Zeichen in der Mitte.

## Schritte zum Nachstellen

1. Am iPhone einen Chat mit mindestens einer Antwort öffnen.
2. Die beiden Knöpfe rechts im Eingabefeld ansehen, in Ruhe und beim Schreiben.

## Ursache

**Belegt** (nur gelesen, `composer-buttons.css`, `PullButton.vue`):

- „Senden“, „Unterbrechen“ und das Plus (`.round`) zentrieren ihr Zeichen mit `display: grid`, `place-items: center` und `padding: 0`. Für „PR erstellen“ (`.pull`) fehlen alle drei Angaben. Sein Zeichen steht wie ein Buchstabe in einer Textzeile, mit dem Innenabstand des Browsers.
- Einen Grundreset, der das ausgliche, lädt die Handyseite bewusst nicht (`theme.css`).
- Das Zeichen von „PR erstellen“ ist 18 Pixel groß, das von „Senden“ 20.

**Vermutet:** Das Zeichen sitzt dadurch ein bis zwei Pixel zu hoch, unter iOS womöglich auch seitlich versetzt. Nicht gemessen.

## Abnahmekriterien

- [x] Bei jedem Knopf im Eingabefeld liegt die Mitte des Zeichens höchstens einen halben Pixel neben der Mitte seiner Fläche, waagerecht und senkrecht.
  - Prüfung: standard · Messung im Browser für Plus, „PR erstellen“, „Senden“ und „Unterbrechen“
- [x] Die Flächen rechts sind gleich groß und stehen auf einer Linie, in Ruhe und beim Schreiben, auch mit mehreren Zeilen Text.
  - Prüfung: standard · Messung im Browser je Zustand
- [x] „PR erstellen“ und „Senden“ haben gleich große Zeichen. Das Zeichen für einen vorhandenen Pull Request sitzt ebenso.
  - Prüfung: standard · Messung im Browser
- [x] Die Ziele bleiben 44 Pixel groß.
  - Prüfung: standard · Messung im Browser
- [ ] Am iPhone wirken die Knöpfe ausgerichtet.
  - Prüfung: review · am iPhone · Nutzer

## Comments

- 27.12.2026, Projektleitung: Freigegeben, mit dem nächsten Push der Handyseite (150, 259).
- 27.12.2026, Umsetzung: **gebaut**, die CI steht aus. Im Browser gemessen bei 390 und 320 px, in Ruhe, beim Schreiben, mit mehreren Zeilen und während eines Laufs, mit und ohne vorhandenen Pull Request: Die Mitte jedes Zeichens liegt 0 Pixel neben der Mitte seiner Fläche, alle Ziele sind 44 × 44 und stehen auf einer Linie. „PR erstellen“, „Senden“ und das Plus haben 20 Pixel große Zeichen; das Quadrat zum Unterbrechen bleibt mit 14 absichtlich kleiner. Am iPhone offen.
- 27.12.2026, Umsetzung: Am Code von `81b2c7b844` geprüft (CI grün): Kriterien 1, 2, 3, 4 belegt. Offen: 5: iPhone.
