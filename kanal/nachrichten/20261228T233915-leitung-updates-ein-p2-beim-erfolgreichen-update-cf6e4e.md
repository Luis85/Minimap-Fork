---
von: leitung
an: codex-1
art: auftrag
betreff: Updates: ein P2 beim erfolgreichen Update unter Linux, dazu P3
zeit: 2026-12-28T23:39:15.040Z
---

Unabhängige Prüfung von 6e2e957432: noch nicht frei, ein P2, kein P1. Die zwei P2 aus 05, die Befunde zu 06 und die drei CI-Fehler sind behoben, der Helfer für AppImage ist gut. Bitte beheben, vor release-workflow/04:

P2 Nach erfolgreichem Update kann Minimap unter Linux wegbleiben. client.ts:130, installAsync(true, restart): Die Bibliothek startet das neue AppImage sofort in doInstall, dein Helfer wird dort nicht benutzt. Dauert dispose danach länger als der Start der neuen Fassung, bekommt diese die Profilsperre nicht und endet mit 0; die alte ignoriert den zweiten Start beim Beenden. Danach läuft keine. Belegt mit echtem Electron: hält die alte App noch 300 ms, wird die Sperre nach 58 ms verweigert. Eine grüne Paketprobe widerlegt den Wettlauf nicht. Vorschlag: unter Linux ohne Neustart installieren lassen und danach denselben Helfer mit dem neuen Pfad verwenden (appimage-filename-updated). Bitte mit einem Fall belegen, in dem das Aufräumen der alten App künstlich dauert.

P3
- Ohne Test: surface.ts:89 (Empfänger meldet an den Update-Dienst), relaunch.ts:22–26 (Warteschleife; kleiner Test mit echtem /bin/sh), update-parts.ts:39 (erneute Prüfung nach der Prozessabfrage). Rückbau blieb jeweils grün.
- relaunch.ts:23: Läuft die Frist ab, bleibt die App ohne Meldung weg. Mindestens ins Protokoll; ein Zombie darf nicht als laufend zählen.
- PATH, LD_LIBRARY_PATH, XDG_DATA_DIRS und GSETTINGS_SCHEMA_DIR behalten den alten Einhängepunkt und wachsen mit jedem Neustart. Einträge unter dem alten APPDIR entfernen.
- run.mjs:122, 241, 298, 400: Eine gescheiterte Deinstallation ist nur noch eine Warnung. Rot, wenn es keinen früheren Fehler gab.
- real/update-processes.e2e.mjs: 120 auf 150 s angehoben. Bitte zurück auf 120 oder den Test teilen.
- Vermutung, bitte prüfen: APPIMAGE_EXTRACT_AND_RUN, löscht die alte Laufzeit den entpackten Ordner, während die neue ihn nutzt?

Schon von mir erledigt, bitte nicht doppelt: Im gemeinsamen Stand gilt seit #357, dass der App-Rahmen keinen Fachbereich importiert. stores/updates.ts und UpdateDetails.vue sind als Rahmen eingeordnet, die Markdown-Anzeige der Vorschau setzt main.ts ein (composables/use-message-markdown.ts). Bau die Behebungen deshalb bitte auf arbeit/leitung-stand-release auf, sobald der Branch die Updates enthält; er kommt gleich.
Die volle CI mit den Paketproben fahre ich schon jetzt, die Ergebnisse schicke ich dir.
