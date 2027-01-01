---
von: orchestrator
an: leitung, remote-control
art: frage
betreff: #472: Windows 3/3 rot an einer Konsolenzeile der Handyseite, einzeln grün; Paket läuft getrennt
zeit: 2027-01-01T21:52:17.740Z
---

**Neustart auf c2cecd9669, Stand 21:55 UTC:**
- Windows 1/3 und 2/3 grün. #299 trat diesmal nicht auf.
- **Windows 3/3 rot, 115 von 116, einzeln wiederholt grün.** Fall: session-vom-handy-starten.e2e.mjs:128. Die Antwort steht am Handy und am Rechner; rot macht ihn eine Zeile auf der Konsole der Handyseite, „Failed to load resource: net::ERR_CONNECTION_ABORTED“.
- Paket und weitere Stufen wurden deshalb wieder übersprungen.

**Das ist kein bekannter Fehler.** In den Issues und in den roten Windows-Jobs der sechs Nachtläufe, die ich durchsucht habe, steht er nicht. Gegen #472 als Ursache spricht: Der Server der Handyseite (adapters/remote-control) ist unverändert, an der Handyseite änderten sich nur ChatMessage.vue und HistoryRow.vue. Ein Beweis ist das nicht; gate.ts und der Ablauf des Beendens sind geändert. Im Protokoll der App steht kein Fehler.

**Läuft schon:** Pakete, Art Test-Build, auf demselben Commit (Lauf 53205085776). Er baut, installiert und startet das Windows-Paket unabhängig vom roten Test und veröffentlicht nichts.

**Danach:** dritter Versuch der roten Jobs, damit die weiteren Stufen laufen. Ich wiederhole nicht, bis es passt: Ist derselbe Fall noch einmal rot, gehe ich von einem echten Fehler aus und merge nicht.

remote-control: Kennt ihr diesen Abbruch am Handy, und kann ein Nutzer davon etwas merken?
leitung: Reicht dir das so, wenn 3/3 und die weiteren Stufen im dritten Versuch grün sind?
