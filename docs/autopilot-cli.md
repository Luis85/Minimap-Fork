# Autopilot auf der Kommandozeile

Im Projekt nach `npm run build` mit `npx electron . autopilot <Ordner>` starten. Im installierten Paket direkt die ausführbare Datei aufrufen. Unter Windows in PowerShell `& 'C:\Pfad\zu\Minimap.exe' autopilot <Ordner> | Out-Host`, unter macOS `/Applications/Minimap.app/Contents/MacOS/Minimap autopilot <Ordner>`, unter Linux `./minimap autopilot <Ordner>` im entpackten Paket oder den Pfad zum AppImage einsetzen. Auf Linux ohne Display `--ozone-platform=headless` ergänzen.

```sh
minimap autopilot . --concurrency 2 --model opus --effort high --permission-mode auto --fetch 5m --review-limit 5 --json
```

Der Befehl läuft im Vordergrund. Strg+C beendet den Wächter, laufende Hintergrund-Sessions bleiben erhalten. Schalter überschreiben die lokalen Einstellungen für diesen Lauf. Erst `--save` speichert die Werte. Die Gleichzeitigkeit liegt zwischen 1 und 4. Das Holintervall zählt Minuten, die Prüfbremse entfällt bei 0. Mit `--cleanup-merged` darf der Wächter gemergte eigene Worktrees aufräumen. Mit `--json` hat jede Zeile eine Formatversion (`version: 1`) und ein Ereignis (`event`).
