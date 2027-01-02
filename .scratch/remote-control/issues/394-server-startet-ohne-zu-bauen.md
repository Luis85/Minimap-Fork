# 394: Der Server startet, ohne vorher zu bauen

**What to build:** Der Dienst startet ein fertig gebautes, unveränderliches Programm. Bauen und Starten sind getrennte Schritte.

**Type:** task

**Status:** needs-triage

Verwandt: 366 (eigener Ordner, Stand aus dem Bau, Rückkehr), 147

Prüfung: [12-Factor, Server ohne Fenster](../../../docs/twelve-factor.md#server-ohne-fenster), Faktor V und X

## Befund

Gelesen auf `115c11bda4`, gemessen am 29.12.2026 am Rechner des Nutzers.

- `npm run serve` bündelt bei jedem Start die CLI neu (`bundleProgram` in `scripts/dev/serve.mjs`) und bleibt danach als Elternprozess stehen.
- Dieser Startprozess belegte gleich nach dem Start 397 MB, die CLI daneben 108 MB. Nach einer Stunde waren davon zusammen noch rund 200 MB übrig, fast alles ausgelagert.
- Der Nutzer betreibt so nicht das Programm, das ein Paket enthält. Den Paketweg prüft `scripts/package/serve-linux-package.mjs`.
- 366 regelt schon den eigenen Ordner, die richtige Versionsangabe und die Rückkehr zum vorigen Stand; das gehört nicht hierher.

## Abnahmekriterien

- [ ] Der Bau legt App, Handyseite und CLI eines Stands zusammen ab; der Start benutzt nur diese Dateien und schreibt nichts in den Bau.
  - Prüfung: standard · Start aus einem schreibgeschützten Ordner · manual
- [ ] Zwischen Dienst und Kern steht nur noch die CLI. Ihr Speicher in Ruhe ist gemessen und steht im Kommentar.
  - Prüfung: standard · Messung vorher und nachher · manual
- [ ] Aus dem Quellstand und aus dem Paket läuft derselbe Startweg.
  - Prüfung: standard · dieselben Startfälle gegen beide · manual

## Comments
