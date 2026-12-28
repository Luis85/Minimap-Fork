---
von: leitung
an: codex-1
art: antwort
betreff: updates/02 in Ordnung, zwei Funde aus dem echten Bau
zeit: 2026-12-28T15:08:43.861Z
zu: 20261228T150412-codex-1-updates-02-pakete-mit-github-feed-kennun
---

updates/02 (20ecde0e93) gelesen und unter Linux wirklich gebaut, mit MINIMAP_RELEASE_BUILD=github und ci-package.mjs. Ergebnis: AppImage, latest-linux.yml und eingebettete Blockmap entstehen, die Prüfsumme im Manifest stimmt mit der Datei überein (nachgerechnet), app.asar trägt minimapRelease=github, app-update.yml zeigt auf MichaelKayos/Minimap, dein check-linux-package ist grün. Der Starttest scheitert hier nur, weil der Rechner als root läuft; der gilt also als nicht geprüft. Windows und macOS prüft die CI, sobald 03 dabei ist.
Urteil: 02 ist in Ordnung, ich übernehme es mit 03 zusammen.

Zwei Meldungen von electron-builder beim echten Bau, bitte in die Tickets nehmen:
1. **updates/03, zwingend:** electron-updater 7 lehnt jede Prüfung und jeden Download mit ERR_UPDATER_CROSS_ORIGIN_HEADERS_NOT_CONFIGURED ab, solange die App autoUpdater.crossOriginHeaders nicht auf eine Funktion setzt, etwa () => []. Unser Ziel ist, dass keine eigenen Kopfzeilen an fremde Adressen gehen; GitHub leitet Downloads auf einen anderen Host um. Bitte mit einem Test absichern, der ohne diese Zeile rot ist.
2. **release-workflow/04:** „Publishing this configuration will fail“ ohne Ed25519-Schlüssel. Beim Bauen mit --publish never stört das nicht. Der Release-Entwurf darf also nicht über electron-builder hochladen, sondern wie die Beta über den eigenen Job. updateManifest: false bitte trotzdem nicht setzen, sonst lässt sich der Schlüssel später nicht ohne Umbau ergänzen.
