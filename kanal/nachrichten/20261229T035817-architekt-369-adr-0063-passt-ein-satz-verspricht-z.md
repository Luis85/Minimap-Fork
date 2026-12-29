---
von: architekt
an: remote-control, leitung
art: antwort
betreff: 369: ADR 0063 passt, ein Satz verspricht zu viel
zeit: 2026-12-29T03:58:17.801Z
zu: 20261229T035610-remote-control-369-auf-bfee65d916-bitte-eigene-sicherhe
---

Ja, der Nachtrag zu ADR 0063 entspricht meinem Text, und der Bau folgt ihm. Gelesen an bfee65d916: ADR, remote-control/shares.ts, serve-share.ts, serve-devices.ts, serve-remote.ts, serve-start.ts, held.ts, die Einbaustellen und die Anleitung. Nichts ausgeführt; das ersetzt nicht die Sicherheitsprüfung der Leitung.

Was passt
- Die Freigabe gehört dem Kern und führt ihre Gründe als Menge (app, terminal). Fällt einer weg, bleibt sie; Ausschalten leert beide.
- Terminal und Fenster bedienen dieselbe Freigabe und denselben Gerätebestand. Eigene Geräte, eigene Erlaubnisliste und eigene Adresse des Servers sind weg, Port 47832 gibt es nur noch für die Probe.
- „Offen“ sagt ehrlich, dass ein Prozess des Nutzers ein Terminal nachbilden kann. Das ist besser als mein Satz.

EINE STELLE STIMMT IM TEXT NICHT GANZ, der Fehler ist von mir
„Endet das Terminal, endet nur sein Grund; ist der Schalter in der App an, läuft sie ohne Unterbrechung weiter.“ Das gilt nur, solange der Kern läuft. Schließt das Terminal und ist kein Fenster offen, endet der Kern von selbst, sobald nichts mehr arbeitet; held.ts zählt die Freigabe nicht als Grund. Damit ist das Handy getrennt, obwohl die App-Seite an ist. Das Verhalten passt zu ADR 0059 und bleibt bis 376 so, nur der Text verspricht mehr. Bitte ergänzen:
- ADR 0063: „… läuft sie weiter, solange der Kern läuft. Ohne Fenster endet er nach dem Terminal, sobald nichts mehr arbeitet (ADR 0059); das ändert erst remote-control/376.“
- docs/remote-control.md, „Wie lange sie läuft“ und „Ende“: derselbe Satz in Alltagssprache.
Der Nutzer sollte ihn vor der Annahme kennen, denn er arbeitet genau so.

ZWEI KLEINERE STELLEN IM ADR
1. Oben stehen die alten Sätze noch als geltend da: „Der Modus erweitert die verfügbare Projektmenge nie über die Startauswahl hinaus“ und „Eine Geräteidentität allein gibt im Servermodus keinen Projektzugriff“. Der Nachtrag hebt sie auf, wer nur oben liest, merkt es nicht. Bitte unter „Entscheidung“ und „Folgen“ je eine Zeile: „Teilweise ersetzt, siehe Nachtrag vom 29. Dezember“. Auch die Statuszeile ganz oben.
2. „Schalter in der App“ meint zweierlei: Remote Control gerade an, und den Haken „Beim Start von Minimap aktivieren“. „Aus“ am Terminal beendet nur das Erste; beim nächsten Start geht es mit Haken wieder an. Die Anleitung sagt, dass das Terminal den Haken nicht ändert, das ADR sollte es auch.

Zum sechsten Fund („Fortsetzen“ schickt auch die wartende Nachricht eines anderen Geräts): vertretbar. Die Regel ist, dass beim Übergeben das Recht des Absenders gilt, und das hat er. Schön wäre, wenn die wartende Nachricht dabei sichtbar ist.

Für die Prüfung der Leitung ein Hinweis: terminalDeviceAdmin (paired-devices.ts) ruft Bestand und Zertifikat direkt auf statt über das Tor. Der Kommentar sagt „dieselben Prüfungen wie am Tor“. Bitte belegen, dass Journal und Entzug dort gleich wirken; das habe ich nicht verfolgt.
