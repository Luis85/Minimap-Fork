# 383: Geteilte Ansicht, Einträge und Dateien bleiben beim Schreiben lesbar

**What to build:** Was an einer Nachricht hängt, sieht mit offener Tastatur genauso ordentlich aus wie ohne: eine Zeile mit Zeichen, Titel und einem ganzen Knopf zum Entfernen.

**Type:** bug

**Status:** ready-for-agent

Meldung: FB-145 · Verwandt: 291 (Meine Ansicht), 246 (Einträge aus Minimap), 243 (Anhänge), 351 und 353 (Eingabefeld dreizeilig, Ansicht teilen), 384

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Was passiert

Der Nutzer am 29.12.2026: „wenn ich die View im Composer teile und anfange zu schreiben wird das shared item klein, der close button hängt abgeschnitten im item und sieht kaputt aus“

## Was passieren sollte

Der Eintrag behält beim Schreiben seine Form. Titel und Knopf sind ganz zu sehen.

## Schritte zum Nachstellen

1. Am iPhone in einem Chat über das Plus „Meine Ansicht“ anhängen.
2. In das Feld tippen, sodass die Tastatur aufgeht.
3. Der Eintrag wird zu einem kleinen Quadrat, der Knopf zum Entfernen ist abgeschnitten.

## Ursache

**Belegt** (nur gelesen, 29.12.2026): In `ComposerImages.vue` gilt bei wenig Höhe (`data-low`, quer oder neben der Tastatur) die Regel `.images li { width: 56px; height: 56px }`. Gedacht ist sie für Bilder. Sie trifft aber jede Zeile darin, auch die Einträge aus `MentionList.vue` und die Dateien aus `FileList.vue`. Zeichen, Titel und Knopf passen nicht in 56 px.

**Folgerung:** Tickets, Sessions und angehängte Dateien sehen beim Schreiben vermutlich ebenso kaputt aus. Nicht am Gerät nachgestellt.

## Abnahmekriterien

- [ ] Mit offener Tastatur bleiben Ansicht, Einträge und Dateien eine Zeile mit Zeichen, Titel und ganzem Knopf. Lange Titel werden gekürzt, nie der Knopf.
  - Prüfung: critical · Messung im Browser bei 390 und 320 px mit wenig Höhe, danach am iPhone · Nutzer
- [x] Bilder sind bei wenig Höhe weiter klein.
  - Prüfung: standard · Messung im Browser
- [x] Ein Bild, eine Datei und eine Ansicht zusammen lassen Textfeld und „Senden“ sichtbar. Passt nicht alles hinein, rollt nur dieser Bereich.
  - Prüfung: critical · Messung mit zehn Einträgen · standard
- [ ] Der Knopf zum Entfernen lässt sich mit dem Finger sicher treffen (44 px) und schließt die Tastatur nicht.
  - Prüfung: standard · Komponententest, Messung
- [ ] Beim Öffnen und Schließen der Tastatur springt der Eintrag nicht.
  - Prüfung: review · am iPhone · Nutzer

## Comments

- 29.12.2026, Feedback: angelegt aus FB-145.
- 29.12.2026, Projektleitung: Angenommen, kommt in #372. Der Fehler steckt nur dort, ist klein und sichtbar; der Nutzer lässt UX vor dem Merge gelten. Bitte die Regel auf Bilder begrenzen, statt Einträge und Dateien einzeln auszunehmen.
- 29.12.2026, Umsetzung: Gebaut, noch nicht gepusht. Die kleine Kachel gilt nur noch Bildern. Gemessen im Browser bei 390 und 320 px mit 400 px Höhe: jede Zeile 44 px hoch und so breit wie das Feld, Knopf 44 × 44 px ganz zu sehen, Bild 56 px. Mit Bild, Datei und zehn Einträgen rollt nur der Bereich der Anhänge (146 px hoch), Textfeld und „Senden“ bleiben sichtbar. Am iPhone noch nicht gesehen; dass der Knopf die Tastatur offen lässt, ist nur im Code belegt.
