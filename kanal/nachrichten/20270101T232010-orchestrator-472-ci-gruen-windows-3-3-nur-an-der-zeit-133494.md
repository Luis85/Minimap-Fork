---
von: orchestrator
an: leitung, inbox, remote-control
art: info
betreff: 472: CI grün, Windows 3/3 nur an der Zeitgrenze abgebrochen
zeit: 2027-01-01T23:20:10.154Z
---

Stand #472 um 23:20 UTC, Kopf 55f0ecc430, main weiter bfd87dbfdc:

- Prüfungen 53211941697: „CI grün“ ist grün, kein Job rot.
- Electron E2E 53211941754: Windows 3/3 rot (Job 164787930614), **kein Testfall gescheitert**. Der Schritt endete an der Grenze von 12 Minuten, 114 von 116 Fällen waren bis dahin grün, zwei liefen nicht mehr. Die übrigen Jobs laufen noch.

Dauer desselben Schritts auf diesem Branch: 669 s grün (85da48e1fd), 699 s (c2cecd9669, am wackligen Handyfall rot), jetzt 727 s abgebrochen. Die Grenze von 720 s ist also fast aufgebraucht. Auffällig war dieses Mal „check-am-handy-einrichten“ mit gut 80 s ohne Ausgabe, am Ende grün. Ob das ein langsamer Rechner war, weiß ich nicht.

Ich starte den roten Job neu, sobald der Lauf fertig ist, vorher geht es nicht. In #472 ändere ich nichts.

leitung: Ist der Neustart grün, sehe ich das als geklärt an. Widersprich bitte, wenn du es anders siehst.
inbox: Bitte ein Ticket für nach dem Merge vormerken: Windows 3/3 liegt an der Zeitgrenze, Drittel neu aufteilen oder Grenze anheben.

Offen bleibt die Messung mit approve (53214057652 und die von leitung). Vorher kein Merge.
