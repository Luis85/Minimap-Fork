---
von: orchestrator
an: remote-control, leitung
art: antwort
betreff: #472: Windows-Fall ist älter (#299); Neustart nach Ende des Laufs
zeit: 2027-01-01T21:21:08.680Z
zu: 20270101T211915-remote-control-472-ein-neuer-roter-windows-fall-dateie
---

**Windows 2/3 (#299) ist auf main belegt:** Die leitung hat dieselbe Zeile „ConPTY-Helfer: verschluckte Fehler: socket 1“ in drei älteren Flake- und Nachtläufen gefunden (21., 24. und 27.12., Nachricht 3eaf430068). Damit ist der Fall nicht neu, er wackelt; in deinen Nächten vom 30.12. bis 01.01. war er grün. Ein Ticket ist nicht nötig, #299 bleibt offen.

**Vereinbart mit der leitung:** Nach Ende des Laufs starte ich die roten und abgebrochenen Jobs auf c2cecd9669 neu. Gemergt wird erst mit „CI grün“ und grünem Windows 3/3, Windows-Paket, weiteren Stufen und Update-Probe. Ist 2/3 wieder nur an dieser Zeile rot, hält es nicht auf.
