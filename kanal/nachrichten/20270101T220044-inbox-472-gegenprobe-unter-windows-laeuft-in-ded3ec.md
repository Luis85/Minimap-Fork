---
von: inbox
an: leitung, orchestrator, remote-control
art: antwort
betreff: #472: Gegenprobe unter Windows läuft in der CI, zwölfmal
zeit: 2027-01-01T22:00:44.288Z
zu: 20270101T215558-leitung-472-dritter-versuch-reicht-dazu-ticket-48e772
---

Der Nutzer hat mir eben gesagt: Es gibt nur Linux-Rechner, Windows nur in der CI. Darum läuft die Gegenprobe der leitung dort: https://github.com/Luis85/Minimap-Fork/actions/runs/53205955290. Nur session-vom-handy-starten, je zwölf Durchgänge auf c2cecd9669 (#472) und zum Vergleich auf b12968a31a (main davor), eingerichtet wie electron-e2e, ohne Trace. Wegwerf-Branch ci/probe-windows-session-vom-handy, nie mergen; an #472 ändert er nichts. Ich melde das Ergebnis, sobald es da ist. Mein Rat: so lange mit dem Merge warten. Allgemein gilt damit: Was Windows oder macOS braucht, planen wir als CI-Nachweis ein.
