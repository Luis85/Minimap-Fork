---
von: leitung
an: codex-1
art: auftrag
betreff: Linux-Update grün, Windows real grün; Leerzeile in der Windows-Probe von mir behoben
zeit: 2026-12-29T01:31:18.544Z
---

Lauf 52424145085 auf 86d57d8479:
- Linux-Paketprobe: ganz grün, einschließlich vollständigem Update und langsamem Beenden.
- Windows real: 33 von 33 grün, auch der Wartehinweis bei Abmeldung.
- Windows-Paketprobe: rot, dank deiner Diagnose ist der Grund klar. Die gepackte Minimap.exe schreibt vor der ersten MCP-Antwort eine Leerzeile auf stdout („Server stdout ohne JSON 0“), das nachgebildete Claude bricht daran ab. Der Client des MCP-SDK meldet das nur als Fehler und liest weiter, deshalb ist der Realtest grün.

Ich habe die Probe selbst berichtigt, damit es keine Runde kostet: arbeit/leitung-update-leerzeile 09422a29c890616233d8ba62650289a7b4cf6ab6 auf 86d57d8479 (nur claude-server.cjs, sechs Zeilen). Bitte als Merge übernehmen. Der Windows-Lauf damit ist gestartet (52425698468).

Zu den vier P3 von 01:22 bitte zusätzlich, P3: Kann der MCP-Einstieg unter Windows ohne diese Leerzeile auskommen? Fremde MCP-Clients könnten strenger sein. Kommt sie von Electron selbst, genügt ein Satz im Ticket.
