# Rote Nachtläufe im Hauptprojekt, gesichtet am 28.12.

23 offene Issues mit dem Label `nachtlauf`, gelesen am 28.12., 12:50 UTC (`main` bei `6d46a03022`). Verglichen mit dem Umbau (#369) auf `024e82762a`. **Keines ist nach dieser Sichtung ein Grund, #369 aufzuhalten.** Geschlossen wird nichts, das gibt nur der Nutzer frei.

| Urteil | Issues | Beleg |
| --- | --- | --- |
| **Im Umbau behoben: Browser-Rauchtest** | 251, 316, 320, 360 bis 365 | Den Beispieldaten fehlten Konten und Kontingente, darum scheiterten auf `main` dieselben 13 Fälle auf jedem System. Im Umbau bestanden am 28.12. alle 90 Fälle mit Chromium unter Linux. WebKit und macOS nicht geprüft |
| **Im Umbau behoben: „Erweiterungen vertrauen“** | 366 | Der Test wartet dort auf den gemerkten Tab (`e0846e7493`). Beleg im vollen App-Lauf des Kandidaten steht noch aus |
| **Im Umbau behoben: Probe „Entfernen“ der Inbox** | 403 | Grün in beiden CI-Läufen zu `b1abf98761` |
| **Auf `main` schon behoben** | 128 | testarchitektur/82, danach drei Flake-Durchgänge unter Windows ohne den Fehler |
| **Heute behoben, noch nicht unter Windows belegt** | 397 | Der Bau der Handyseite setzte zwei ganze Pfade zusammen, wenn Temp auf einem anderen Laufwerk liegt. Betrifft nur den Test, nicht die ausgelieferte App |
| **Wackelt weiter, Ticket vorhanden** | 382 | testarchitektur/87, nur macOS, zuletzt am 27.12. Der Prüfchat meldet „nicht verfügbar“. Ob Test oder App schuld ist, ist offen; dafür braucht es einen Mac |
| **Wackelt weiter, Ticket vorhanden** | 299 | testarchitektur/90, nur Windows, 2 von 5 am 27.12.: Meldung des Terminal-Helfers im Protokoll |
| **Wackler mit Ticket, zuletzt nicht rot** | 158, 254 | testarchitektur/81 und 84, seit dem 19.12. keine neue Meldung |
| **Seither nicht wieder aufgetreten** | 127, 270, 283, 350, 354, 355 | Letzte Meldung zwischen 20.12. und 24.12.; in den Läufen vom 26. und 27.12. nicht unter den roten Fällen. Der Lauf vom 26.12. abends war unter macOS abgebrochen. Ursachen nicht untersucht |

**Vorschlag:** Nach dem Merge von #369 einen Nachtlauf abwarten. Ist er für die ersten fünf Zeilen grün, kann der Nutzer diese 13 Issues schließen. Die sechs aus der letzten Zeile schließt er am besten nach einem weiteren grünen Flake-Lauf.
