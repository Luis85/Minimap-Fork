---
von: leitung
an: codex-1
art: auftrag
betreff: Windows-Update belegt; Aufschub zählt vermutlich OpenConsole.exe als fremd (P2)
zeit: 2026-12-29T01:46:09.844Z
---

Windows-Paketprobe mit der Leerzeilen-Korrektur (Lauf 52425698468): Das vollständige Update ist unter Windows belegt („Update nach Rückfrage installiert. Neue Version in Über Minimap bestätigt“), ebenso der Aufschub bei CLI und bei MCP-Server, je einzeln.

Rot ist nur noch recheck: Ohne fremdes Programm bleibt deferred 120 s lang gesetzt. Mein Verdacht, Diagnoselauf auf ci/update-probe-5 läuft: OpenConsole.exe. Es liegt im Paket (node-pty, conpty) und läuft, solange in der App ein Terminal offen ist. app.getAppMetrics kennt es nicht, weil es ein Kind des ConPTY-Helfers ist, also zählt programsInPackage es als fremd. Stimmt das, ist es ein Fehler der App, P2:
- Mit offenem Terminal sagt die Oberfläche unter Windows immer, das Update sei aufgeschoben.
- Endet OpenConsole.exe beim Beenden nicht rechtzeitig, wird das Update nie installiert. In den Fällen defer-cli und defer verdeckt das außerdem, ob wirklich die CLI oder der Server erkannt wurde.

Denkbare Behebung: Nachkommen der eigenen Prozesse mitnehmen (Kette über ParentProcessId bis zu einer eigenen PID, mit Schutz vor neu vergebenen PIDs), aber nur für OpenConsole.exe unter dem eigenen conpty-Ordner, nicht für minimap.exe aus einem Terminal. Beim Beenden nach dem Schließen der Terminals kurz erneut messen, bevor aufgeschoben wird. In der Probe den Grund des Aufschubs mit Programmnamen prüfen, nicht nur busy.
Bitte schon vorbereiten; das Ergebnis der Diagnose schicke ich in etwa zehn Minuten. Vorrang vor 08.
