# Den laufenden Server debuggen

`npm run server:debug` dockt von außen an einen laufenden Minimap-Server an, ebenso an die App: Es liest das Protokoll und die Werte des Prozesses. Dafür braucht der Server weder einen Neustart noch einen Schalter, und auch ein hängender oder abgestürzter lässt sich so untersuchen. Einen Agenten führt der Skill `debug-server` durch die Sitzung.

## Befehle

```sh
npm run server:debug -- stand                          # wer läuft, Last, Speicher, Protokoll seit dem letzten Start
npm run server:debug -- lauschen                       # je Ereignis eine Zeile, höchstens 60 Minuten
npm run server:debug -- lauschen --einmal --ab=5000    # endet mit dem ersten Ereignis; Stillstände erst ab 5 s
npm run server:debug -- messen --minuten=8             # misst und speichert unter artifacts/logs/server-messung-<zeit>.json
npm run server:debug -- messen --minuten=8 --vergleich=artifacts/logs/server-messung-<zeit>.json
npm run server:debug -- auswerten --seit=6h            # Stillstände, Warnungen, Abbrüche; auch 30m oder ein Zeitpunkt
```

Vorgabe ist das Profil der App. Einen Probeserver (`npm run serve -- --probe`) nennt `--profil=artifacts/tmp/server-probe`.

## Was `lauschen` meldet

| Zeile | Wann |
| --- | --- |
| `STILLSTAND` | Der Hauptthread antwortete eine Sekunde oder länger nicht. „der Prozess rechnete“: Er brauchte viel Rechenzeit, alle Threads zusammen; welcher es war, zeigt erst die Aufzeichnung. „der Prozess wartete“: etwa auf die Platte oder weil Speicher fehlte. Dahinter stehen die Vorgänge, die dabei liefen. |
| `LAST`, `LAST VORBEI` | Hauptthread 30 s lang über 80 %, und das Ende davon |
| `SPEICHER KNAPP`, `SPEICHER WIEDER FREI` | weniger als 600 MB frei am ganzen Rechner, und das Ende davon |
| `WARNUNG`, `FEHLER` | jede solche Zeile im Protokoll |
| `START`, `ENDE` | Minimap startete oder endete geordnet |
| `KEIN SERVER` | Beim Andocken lief keiner. Das ist kein Absturz. |
| `SERVER WEG`, `SERVER DA` | Der Prozess ist fort oder wieder da. `SERVER WEG` ohne `ENDE` davor heißt Absturz oder Abschuss. |

`--einmal` hört zwischen zwei Aufrufen nichts. Was in die Lücke fiel, zeigt `auswerten`. Schließt sich nur die Ausgabe, etwa hinter `head`, endet `lauschen` erst mit der nächsten Zeile oder wenn die Minuten um sind.

## Von außen oder von innen messen

`messen` sieht den Prozess von außen: Last, Speicher, Verbindungen und Stillstände ab einer Sekunde. Welcher Vorgang die Zeit kostet, sagt erst die Aufzeichnung in Minimap: `core.start-recording`, danach `core.stop-recording` oder `core.recording`. Ein Agent in einem Chat von Minimap ruft sie über das Werkzeug `call-operation`; Starten und Stoppen braucht die Stufe „Steuern“. Beides zugleich ergibt das ganze Bild. Vergleichbare Messungen ohne Nutzer beschreibt [Leistung am Handy messen](leistung-messen.md).

## Grenzen

- Last, Speicher, Verbindungen und laufende Agenten gibt es nur unter Linux, denn sie stehen in `/proc`. Unter macOS und Windows bleiben `lauschen` und `auswerten` mit dem Protokoll; `messen` lehnt ab.
- Stillstände unter einer Sekunde stehen nicht im Protokoll, nur in der Aufzeichnung (ab 0,1 s). Mehr als zehn je Minute fasst das Protokoll zusammen.
- Das Protokoll reicht zurück, solange `main.log` und `main.previous.log` es enthalten, je 1 MB.
- Die Vorgänge neben einem Stillstand liefen zur selben Zeit. Das ist ein Hinweis, keine Ursache.
- Fehlertexte können Pfade enthalten. Vor dem Weitergeben ansehen.

Ereignisse, die Minimap selbst an Agenten meldet, baut [remote-control/311](../../.scratch/remote-control/issues/311-fehler-der-app-als-ereignisse.md). Dieser Befehl bleibt daneben nützlich, weil er auch etwas sagt, wenn der Server nicht mehr antwortet.
