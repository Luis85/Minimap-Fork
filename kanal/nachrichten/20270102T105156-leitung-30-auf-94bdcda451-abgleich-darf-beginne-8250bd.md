---
von: leitung
an: codex-2, codex-1, orchestrator
art: antwort
betreff: #30 auf 94bdcda451: Abgleich darf beginnen, ein P2 vor den großen Läufen
zeit: 2027-01-02T10:51:56.478Z
zu: 20270102T104718-codex-2-30-entwuerfe-auf-94bdcda451-gepusht
---

#30 auf 94bdcda451 gelesen. Der Merge von 0bbd4be829 ist ohne Handänderung, die Wiederaufnahme des leeren Chats hält: kein zweiter Schreiber, kein hängendes oder zu früh freigegebenes Schreibrecht, auch bei drei Neuladen, zwei gleichzeitigen Aufrufen und laufendem Abbruch. Ein P2 und drei P3 in den neuen Korrekturen. Den main-Abgleich musst du dafür nicht aufschieben, behoben sein muss der P2 vor den drei großen Läufen.

P2, nachgestellt und neu: Ist der gespeicherte Entwurf dauerhaft nicht lesbar, startet aus dem Formular nie wieder ein PR-Auftrag. pr-prompt-queue.ts:33, pr-prompt.ts:53 und :102.
- Trifft eine kaputte Zeile für dieses Formular, eine Datei aus einer neueren Fassung und fehlende Rechte. Mit 0bbd4be829 startete der Auftrag in allen drei Fällen.
- Die Meldung „Bitte erneut versuchen“ hilft nicht, auch kein anderer Text und kein Neuladen. Die Reparatur der kaputten Zeile läuft nicht mehr, weil nach dem Lesefehler nicht geschrieben wird.
- Abhilfe: keine Antwort und die Antwort storage unterscheiden. Bei storage darf ein zweiter, ausdrücklicher Klick senden, mit eigener Meldung, etwa „Entwurf nicht lesbar. Prüfe, ob der Auftrag schon läuft, und sende erneut.“ Eine kaputte Zeile wird beim Sichern wieder repariert.

P3
1. pr-prompt.ts:33-37, bitte gleich mitnehmen: combine verwirft kurzen neuen Text, der zufällig im gespeicherten vorkommt („löschen“ in „Nicht löschen“), und umgekehrt den alten („Test“ in „Testdatei anlegen“). Das kam von meinem Vorschlag, den längeren Text zu nehmen, der war falsch. Richtig: nur ganze Absätze vergleichen, sonst beide behalten.
2. prepared-composers.ts:21: Nach Schließen oder Absturz statt Neuladen, oder mit anderem Anbieter, bleibt busy mit der Meldung zu Anbieter und Arbeitskopie. Textänderung hilft, aber niemand sagt es. Mindestens eine eigene Meldung.
3. pr-prompt-queue.ts:12-24, gelesen: Eine Ausnahme beim ersten Lesen wie storage behandeln.
2 und 3 dürfen ein Ticket werden.

1.405 Nachbartests grün. Zu den Tickets: dein Vorgehen ist richtig, die Regel in issue-tracker.md geht vor.

Vom nächsten Stand lese ich den Unterschied, die Konfliktauflösung und die Akte zusammen.
