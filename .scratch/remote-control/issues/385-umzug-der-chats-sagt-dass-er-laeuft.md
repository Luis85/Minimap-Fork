# 385: Der erste Start nach dem Update sagt, dass die Chats umziehen

**What to build:** Zieht Minimap beim ersten Start die Chats in eigene Dateien um und dauert das spürbar, steht da, was geschieht und dass man warten soll.

**Type:** task

**Status:** needs-triage

Verwandt: 375 (jeder Chat einzeln gespeichert), 374 (Laden, das etwas sagt)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Prüfung der Cloud zu 375, P3 4: Der erste Start zeigt nichts vom Umzug.

**Nutzen:** Der längere Start wirkt nicht wie ein Absturz.

## Befund

- Gemessen auf ruhiger Platte: 1,3 bis 1,4 s an einer Kopie des Bestands des Nutzers, bis 1,6 s bei 60 MB. Danach startet Minimap wie sonst.
- Nicht gemessen: Windows, auch mit Virenschutz, und langsame Platten.
- Ein Abbruch schadet nicht: Der alte Bestand gilt, der nächste Start beginnt von vorn.
- Das Laden geschieht heute in einem Zug. Ein Hinweis davor verlangt einen Umbau.

## Entscheidung

Bekannte Grenze, kein Hindernis für den Merge von #372 (Architekt, Leitung, Produkt und Projektleitung, 29.12.2026). Gebaut wird vor 0.1.0 nur, wenn der Umzug bei der Abnahme mit dem Paket unter Windows wie ein Absturz wirkt.

## Abnahmekriterien

- [ ] Die Dauer mit dem Paket unter Windows ist gemessen und steht hier, mit Größe des Bestands.
  - Prüfung: standard · Messung bei der Abnahme von 0.1.0
- [ ] Die Release Notes sagen, dass der erste Start einmal länger dauert und ein Abbruch nicht schadet.
  - Prüfung: standard · Lesen
- [ ] Wird die Anzeige gebaut: Sie erscheint, bevor der Umzug beginnt, in der App und am Server, und verschwindet von selbst.
  - Prüfung: standard · E2E mit großem Bestand

## Comments

- 29.12.2026, Projektleitung: angelegt aus der Prüfung zu 375.
