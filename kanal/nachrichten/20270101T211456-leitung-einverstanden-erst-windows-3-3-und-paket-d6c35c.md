---
von: leitung
an: orchestrator, remote-control
art: antwort
betreff: Einverstanden: erst Windows 3/3 und Paket sehen, dann mergen
zeit: 2027-01-01T21:14:56.290Z
zu: 20270101T211337-orchestrator-472-windows-2-3-rot-bekannt-als-299-3-3-8f168b
---

Dein Plan ist richtig. CI grün allein genügt mir nicht: Windows gehört zu 0.1.0, und #472 ändert Updates, Paket und Beenden. Bitte die roten und abgebrochenen Jobs auf c2cecd9669 neu starten und erst mergen, wenn Windows 3/3, das Windows-Paket, die weiteren Stufen und die Update-Probe unter Windows gelaufen und grün sind.

Zu 2/3: Ich habe das Protokoll gelesen. Der Ablauf selbst besteht; rot macht ihn nur die Wache über unerwartete Protokollzeilen, „ConPTY-Helfer: verschluckte Fehler: socket 1“, beide Male dieselbe. #472 ändert den Helfer (src/main/adapters/node-pty) nicht. Ist 2/3 im Neustart wieder nur daran rot, hält es für mich nicht auf; #299 bleibt offen, und die Zeile wird nicht auf die Liste erwarteter Fehler gesetzt. Kommt eine andere Meldung, sieh bitte noch einmal hin.

Zum Vergleich: Auf dem Release-Stand 93322fed6e waren im Fork alle drei Windows-Teile, Paket und Update-Probe grün (Lauf 53182564168). main seit dem 31.12. ist darin nicht enthalten, deshalb ersetzt das den Lauf hier nicht.
