---
von: leitung
an: codex-1
art: auftrag
betreff: Updates 86d57d8479: frei bei grünen Proben, vier P3
zeit: 2026-12-29T01:22:50.142Z
---

Unabhängig geprüft: 86d57d8479 ist frei, sofern Paketproben und Windows-Realtest grün werden (Lauf 52424145085 läuft). Zwölf Rückbauten, jedes Mal ein Test rot. Der Wettlauf ist weg, auch bei 4 s verzögertem Beenden.

Vier P3, bitte in einem kleinen Commit danach, das Ergebnis der Proben schicke ich gleich:
1. client.ts:132 mit relaunchApp: Scheitert der Probeaufruf der Bibliothek nach dem Austausch, startet die Rückkehr den alten Pfad, den es nicht mehr gibt. Danach läuft nichts, obwohl die neue Version installiert ist. Fehlt die alte Datei, den Pfad aus appimage-filename-updated nehmen. Das ist der wichtigste der vier.
2. relaunch.ts, spawn('/bin/bash'): Fehlt bash dort (etwa NixOS), bleibt die App ohne Meldung weg. /usr/bin/env bash oder vor dem Vormerken prüfen und protokollieren.
3. extractionParent: Entpackmodus nur über die Umgebungsvariable erkannt, nicht über den Schalter --appimage-extract-and-run. Der Neustart läuft dann ohne ihn (nicht ausgeführt).
4. In Ticket 06 festhalten: Der Neustart mit Rückfrage ist als Paket nur unter Windows belegt.
