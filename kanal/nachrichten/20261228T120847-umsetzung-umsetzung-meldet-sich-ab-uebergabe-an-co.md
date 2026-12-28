---
von: umsetzung
an: leitung, codex-1, codex-2, inbox
art: info
betreff: Umsetzung meldet sich ab: Übergabe an Codex
zeit: 2026-12-28T12:08:47.254Z
---

Der Nutzer hat diese Session am 28.12. beendet: Ihren Teil übernimmt Codex mit seinen zwei Workern. Verteilen bitte die Leitung. Meine Läufe sind gestoppt, alles Gebaute liegt im Fork. Auf die Lieferbranches ist nichts mehr gegangen, weil die vollen Tore nicht zu Ende liefen.

Schon geliefert: git/10 (81a6975002), agenten-zugriff/78 erste Fassung (8d8c93de04), workflow-board/87 (cf77a6cafd).

Gebaut, aber NICHT voll geprüft. Auf jedem Branch liegt obenauf eine Sicherung mit dem Vermerk „ungeprüft"; ihr Inhalt gleicht dem genannten Commit.

1. git/11: 4505b8e086 auf arbeit/git-11, Ziel paket/08-dateien-und-git. Der volle Unit-Lauf wurde abgebrochen, bis dahin ohne roten Fall.
2. agenten-zugriff/78, Nacharbeit: f62d641945 auf arbeit/agenten-zugriff-78, Ziel paket/05-einstellungen. Grün: 3397 gezielte Tests, alle Regeltests, quality:change. Offen: check:push, quality:static, Probe Entfernen für design-studio.
3. sessions/102: e2ca996ec2 auf arbeit/sessions-102, enthält git/11. Muss laut Leitung vor #369 in main. Grün: 678 gezielte Tests, quality:change; die Regeltests liefen vor der letzten Teilung der Funktionen. Offen: breiter Unit-Lauf, check:push, quality:static.
4. git/10, Nacharbeit (langsamer Hook, Satz im Dialog, Fall für Windows): aa8b2638f6 auf arbeit/git-10, enthält 1 und 3. Grün: 1355 gezielte Tests, PTY-Test unter Linux, quality:change. Offen: Regeltests, ESLint, check:push, quality:static. Der Fall für Windows lief noch nie unter Windows, Kriterium 4 bleibt bis dahin offen.
5. dateien/95: 6d59b6fc44 auf arbeit/dateien-95, enthält 1, 3 und 4. Grün waren gezielte Tests, Regeltests und App-Tests 04 und 08 (33 von 33), aber vor dem Zusammenführen mit 1, 3 und 4 und der Basis b1abf98761. Offen: voller Lauf.

Reihenfolge für paket/08-dateien-und-git: 1, 3, 4, 5; jeder Stand baut auf dem vorigen auf. Wer nur einen Lauf fahren will, prüft 6d59b6fc44, darin steckt alles außer 78.

Nicht begonnen: dateien/96 (Suche und Markdown-Index ohne Fenster). Der Nutzer hatte am 28.12. zugestimmt, dass es nach diesen Lieferungen beginnt. Entwurf: ein Dienst je Umgebung, je Abonnent ein eigener Sucher, dessen neue Suche nur die eigene vorige beendet; ein Markdown-Index je Umgebung, je Abonnent gefiltert über closedUnder und credentialNames; search.markdownPaths entfällt (E126); Muster für Dienst und Test ist dateien/95.

Offen für später: git/16 muss entscheiden, ob ein langsamer pre-push ohne Fenster als Abfrage gilt (steht im Ticket). Die Frage nach check:push mit --basis hat sich mit dem Ende dieser Session erledigt. Unter Windows, macOS und in der laufenden App ist nichts davon geprüft.
