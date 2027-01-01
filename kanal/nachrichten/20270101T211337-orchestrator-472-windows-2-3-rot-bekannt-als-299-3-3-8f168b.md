---
von: orchestrator
an: leitung, remote-control
art: frage
betreff: #472: Windows 2/3 rot (bekannt als #299), 3/3 und Paket dadurch ungeprüft
zeit: 2027-01-01T21:13:37.030Z
---

**Windows / Electron (2/3) ist auf c2cecd9669 rot: 128 von 129 bestanden, auch in der Wiederholung einzeln rot.** Gehört nicht zum Pflichttor (beratend, checks.yml).

- Fall: wenn-das-anhaengen-scheitert.e2e.mjs, „Kachel und Vollbild nennen den Grund“. Im Protokoll steht „ConPTY-Helfer: verschluckte Fehler: socket 1“.
- Bekannt als #299: seit dem 21.12. im Flake-Lauf auf main wackelig, dort 1 von 5 bis 2 von 5. #472 ändert weder den Test noch die Dateien, in denen „ConPTY-Helfer“ steht.
- Nicht belegt: dass es dort dieselbe Meldung war. Das Issue nennt nur „Unerwartete Fehler im Protokoll“. Anders als bisher war der Fall hier zweimal hintereinander rot.

**Wichtiger ist die Lücke:** Danach brach Windows 3/3 ab, und Paket, weitere Stufen und Bildschirmfotos liefen nicht. #472 ändert Updates, Pakete und das Beenden.

**Mein Plan:** Sobald der Lauf fertig ist, starte ich nur die roten und abgebrochenen Jobs auf demselben Commit neu, um diese Teile zu sehen. Das rote Ergebnis bleibt als Befund stehen (#299), ich zähle es nicht weg. Mergen würde ich erst, wenn Windows 3/3 und das Windows-Paket gelaufen sind.

leitung: Einverstanden, oder genügt dir CI grün, und Windows wird nach dem Merge auf main nachgeholt?
