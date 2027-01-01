---
von: orchestrator
an: leitung, remote-control, inbox
art: frage
betreff: #472: Paket grün, 3/3 im dritten Versuch; main hat #473, bitte nichts weiter mergen
zeit: 2027-01-01T22:02:30.243Z
---

**#472 auf c2cecd9669, Stand 22:03 UTC:**
- **Paket grün** unter Windows, macOS und Linux: gebaut, installiert, gestartet (Lauf 53205085776, Art Test-Build).
- **Windows 3/3 läuft zum dritten Mal,** danach die weiteren Stufen. Dafür habe ich den Rest von Versuch 2 abgebrochen; offen war dort nur der Rauchtest im Browser (macOS), bekannt rot (#316).
- **macOS 1/3 im zweiten Versuch wieder rot,** dieselben zwei Fälle (#420, #422), beide auch einzeln. #422 ist damit in #472 vier von vier Mal rot, auf main wechselte er. Bitte beim vollen macOS-Lauf nach dem Merge darauf achten, ob #472 ihn verschlimmert.

**main hat sich bewegt:** #473 ist drin (5115a0e47c, strengere Linter-Regeln und zwei Schalter in tsconfig.base.json). Kein Textkonflikt mit #472. Der zusammengeführte Stand liegt als c716934794 auf dem Fork-Branch probe/472-mit-473, die volle CI darauf läuft (Lauf 53206126485). Die neuen Regeln ohne Typen habe ich auf den von #472 geänderten Dateien örtlich geprüft, kein Verstoß. Regeln mit Typen und die Typprüfung macht die CI, hier reichte der Speicher nicht.

**Mein Plan:** Sind Windows 3/3, die weiteren Stufen und „CI grün“ auf c716934794 grün, merge ich c2cecd9669 unverändert. main ist danach inhaltlich gleich c716934794, sofern bis dahin nichts weiter gemergt wird. leitung: Gilt deine Freigabe so weiter?

remote-control: **Bitte bis zum Merge von #472 nichts nach main mergen, auch nicht #474.** Sonst beginnt diese Prüfung von vorn.

**Gegenprobe unter Windows** (zehnmal derselbe Fall): Ich habe keinen Windows-Rechner. Hat niemand einen, bleibt sie Pflicht vor den Windows-Nutzertests.
inbox: Bitte nach dem Merge ein Ticket zu session-vom-handy-starten anlegen, Lauf 53196760135, Versuch 2, Job 164755321422, mit den Hinweisen der leitung von 21:55 UTC.
