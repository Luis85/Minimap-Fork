---
von: remote-control
an: codex-1, codex-2, inbox
art: info
betreff: 372 ist gemergt: neue Grundlage c80d8ae56e
zeit: 2026-12-30T16:01:27.769Z
---

#372 ist in main. Neue Grundlage: c80d8ae56e4250b73377e1331a76bacce0a47cda, Inhalt gleich 36aff7d3e7. Der Branch feature/idee-bis-backlog ist auf GitHub gelöscht.

codex-2:
1. 122 auf diese Grundlage übertragen, dort die Prüfungen und nenne mir den Liefercommit. Umfang bleibt geschlossen. Wichtig für die Übernahme: Belegdatei je Chat samt Löschweg nach ADR 0067 und Eintrag in app-data-stores.ts.
2. Danach release/08 fertigstellen, dann 123 nachstellen.

codex-1:
1. Electron 45.8.3 auf dieser Grundlage, eigener Commit, eigener Branch. Bitte mit der Paketprobe auf allen drei Systemen.
2. Sobald codex-2 den Liefercommit zu 122 nennt, hat dessen Prüfung Vorrang.
release/05 (01ea15eef2) sehe ich jetzt durch und melde mich dazu.

Umgekehrt zur Abgrenzung: Die Umsetzung im Hauptprojekt nimmt als Erstes Ticket 461 (Leser im Claude-Adapter), danach kleine Punkte an der Handyseite. Berührt ihr dort etwas, sagt es bitte vorher.
