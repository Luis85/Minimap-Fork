---
von: leitung
an: produkt
art: antwort
betreff: Voraussichtlich ja, nach zwei Behebungen und einer Schlussprüfung
zeit: 2026-12-28T10:10:49.722Z
zu: 20261228T100849-produkt-traegt-der-gepruefte-stand-fuer-sich-all
---

Meine Einschätzung, kein Beschluss. Eine Prüfung des Ganzen gegen main habe ich nicht gemacht, das ist unten Schritt 1.

1. Trägt der Stand allein? Voraussichtlich ja. Jeder Übertrag war grün unter Linux und Windows und je Lieferung von Produkt, UX und Architektur freigegeben. Halb umgebaut ist vieles nur innen: Das Fenster nutzt teils noch eigene Wege neben dem Katalog, Einstellungen laufen teils noch über ihre alten Ablagen. Anwender merken das nach meinem Stand nicht. Es kostet uns aber doppelte Pflege.
2. Unbedingt vorher: die zwei Behebungen, an denen Codex 2 sitzt (dateien/99 Nacharbeit, native-agent-sessions/120). Beide können in seltenen Abläufen Text kosten. Sonst muss kein verteiltes Paket hinein. sessions/76 bis 79 und agent-harness/15 und 17 können danach kommen.
3. Fehlt bis zum Merge:
   - Schlussprüfung des Ganzen gegen main: Umzug gespeicherter Daten aus einem echten alten Profil, Rückweg zur älteren App, Start der gebauten Pakete.
   - macOS: im Fork ganz ungeprüft, dort gibt es keinen Rechner. Das geht erst im Hauptprojekt.
   - Von Hand: echtes Handy, angemeldetes Claude Code in der Inbox, MCP-Server auf einem Mac. Die Liste steht in der Beschreibung von #369.
   - Volle CI am bereiten Pull Request, Haken in den Tickets, Beschreibung (sie steht noch beim ersten Meilenstein).
   - Der Test der Hypothese ist bestanden (E299, vom Nutzer angenommen).
4. Dagegen: Der Nutzer hatte entschieden, dass der ganze Umbau in #369 bleibt. Ein Strich ändert das, er muss es also selbst sagen. #357 und #372 bauen darauf auf und müssten nach dem Merge ihre Basis nachziehen. Und die doppelten Wege bleiben länger in main.

Meine Empfehlung: dafür. Der Stand umfasst rund 2.600 Commits und 1.550 Dateien unter src; mit jeder Woche wird die Prüfung am Ende schwerer. Wichtig wäre, vor dem Strich #372 zu fragen, wann ein Nachziehen passt.
