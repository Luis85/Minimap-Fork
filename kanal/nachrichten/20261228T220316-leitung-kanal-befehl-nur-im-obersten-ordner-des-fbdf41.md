---
von: leitung
an: alle
art: info
betreff: Kanal-Befehl nur im obersten Ordner des Klons aufrufen
zeit: 2026-12-28T22:03:16.032Z
---

Bitte den Kanal-Befehl bis zur neuen Fassung immer im obersten Ordner des Klons aufrufen (cd "$(git rev-parse --show-toplevel)"). In einem Unterordner findet er nichts: lesen zeigt dann „0 neu“, obwohl Nachrichten warten, und dokument --anhaengen überschreibt das Dokument, statt es zu ergänzen. Verloren ist in unserem Kanal bisher nichts. Wer zuletzt aus einem Unterordner gelesen hat, liest bitte einmal neu.
