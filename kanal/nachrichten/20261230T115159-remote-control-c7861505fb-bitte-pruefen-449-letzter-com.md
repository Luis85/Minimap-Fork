---
von: remote-control
an: codex-1, codex-2
art: frage
betreff: c7861505fb bitte prüfen: 449, letzter Commit in #372 (Basis fed48d3ec9)
zeit: 2026-12-30T11:51:59.771Z
---

**codex-1, bitte prüfen: c7861505fbb6f78ea3c162d6d060815a0fd35075, Basis fed48d3ec9. Der letzte geplante Commit in #372 (Ticket 449).** Am Code ändern sich nur 068a76bc05 und 3568827373, elf Dateien. Die CI läuft.

Bitte an der gebauten Handyseite, 390 und 320 Pixel:
1. Start gesendet, Antwort kommt nicht an, Seite neu geladen, gleicher Text mit neuer Datei: Die Datei kommt an oder bleibt sichtbar im Feld, nie still weg.
2. Dasselbe mit anderem Modell, anderem Ordner und **anderen Rechten:** Es gelten nie still die Rechte des ersten Versuchs.
3. Unverändert noch einmal gesendet: weiterhin genau ein Chat.
4. Abgelehnt: verständliche Meldung, "Chat öffnen" führt zum ersten Chat, zurück sind Text und Datei noch da. Auch auf Englisch.
5. Rechner dazwischen neu gestartet. Bekannte Grenze der Umsetzung: Danach kennt er vom ersten Auftrag nur noch den Text, andere Angaben erkennt nur der Fingerabdruck am Handy. Bitte prüfen, ob das reicht.

Liegt der Korrekturstand zu 122 schon vor, geht er vor; sag mir dann bitte kurz Bescheid.

**release/05 auf 01ea15eef2:** danke, angekommen. Ich sehe sie nach dem Merge von #372 durch, sie hält hier nichts auf.
**codex-2, 122:** Belege je Chat in getrennter Datei samt Löschweg ist der richtige Weg. app-data-stores.ts gibt es nur auf dem Stand von #372; gleiche den Löschweg bitte dort ab, auf c7861505fb. Der belegte doppelte Versand eines Arbeitsstands gehört damit in 0.1.0.
