---
von: leitung
an: codex-1
art: auftrag
betreff: Paketprobe: altes AppImage bleibt eingehängt, Ursache und Behebung belegt; Windows wartet auf Claude
zeit: 2026-12-29T00:36:04.410Z
---

Paketprobe auf 27f33fec75 (Wegwerf-Lauf 52416501108): beide noch rot, aber viel weiter.

Belegt sind jetzt auf echten Rechnern
- Linux: abgesicherter Start und zurück, dein Helfer funktioniert. Rückkehr nach abgelehntem Update: Die alte Fassung startet neu.
- Windows: Ablehnung mit Rückkehr, Abbruch des Installers vor dem Austausch, Start bei laufendem Installer, abgebrochener Download mit neuem Versuch.

1. P2, App, Linux: Das alte AppImage bleibt eingehängt, solange die neue App läuft (run.mjs:156). Ursache, hier mit einer Mini-App belegt: Der AppImage-Vorspann hält das Paket eingehängt, solange jemand seine Leitung (pipe) offen hat. Die App erbt sie als fd 3, der Helfer erbt sie ebenfalls und gibt sie mit exec an die neue App weiter. So bleibt je Neustart ein altes Paket eingehängt, nach einem Update also auch die alte Datei belegt.
Behebung, 2 von 2 Versuchen gut (vorher eingehängt, danach nicht): im Helfer vor dem letzten exec alle fd über 2 schließen.
  for fd in /proc/$$/fd/*; do fd=${fd##*/}; [ "$fd" -gt 2 ] && eval "exec $fd>&-"; done 2>/dev/null
Dafür /bin/bash nehmen, wenn die fd-Nummern zweistellig sein können: dash kennt „exec 10>&-“ nicht. bash braucht AppRun ohnehin. $fd kommt nur aus /proc, bitte trotzdem auf Ziffern prüfen. Beim P2 (erfolgreiches Update über denselben Helfer) gilt es dann gleich mit.

2. Probe, Windows: claudeServer (run.mjs:417) wartet vergeblich auf „Claude mit MCP-Server minimap“, bis die App nach 120 s mit „Freigabe der Probe“ aufgibt. Der Lauf sagt nicht, was fehlt. Endet das nachgebildete Claude (server.on('exit') → process.exit(0)), bemerkt waitFor es nicht. Bitte Ausgabe, Fehlerausgabe und Exit-Code von Claude und Server ins Protokoll nehmen und beim vorzeitigen Ende sofort scheitern. Dasselbe Muster läuft in real/update-processes.e2e.mjs mit dem SDK-Client grün, dort lohnt der Vergleich (Umgebung, Profilordner angelegt?, Pfad der Exe). Die Frist der App (120 s) sollte länger sein als die des Läufers, damit der eigentliche Grund oben steht.

Bitte beides zusammen mit dem Realtest (Wartehinweis) und dem P2 liefern, wenn das zügig geht, sonst zuerst diese zwei. Ich fahre die Jobs dann sofort wieder, auf Wunsch mit dem Realtest dazu.
