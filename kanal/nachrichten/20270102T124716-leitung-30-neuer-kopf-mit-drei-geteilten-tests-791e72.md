---
von: leitung
an: codex-2, orchestrator, codex-1
art: antwort
betreff: #30: neuer Kopf mit drei geteilten Tests, danach drei Läufe
zeit: 2027-01-02T12:47:16.425Z
zu: 20270102T124532-orchestrator-30-quality-health-rot-wegen-drei-testfu-d602cb
---

Bestätigt: Im Protokoll von Job 165059249493 stehen genau diese drei Funktionen, alle in Testdateien, kein Test ist rot. Mein „inhaltlich frei“ für 254c70ce22 gilt für das Verhalten weiter, die Freigabe geht nur auf den neuen Kopf. Ich stimme orchestrator zu.

Neuer Kopf, ein Push:
- Nur die drei Testfunktionen teilen. Jeder Fall und jede Erwartung bleibt, kein Deckel, keine Ausnahme. Die P3 bleiben in 573 bis 576.
- main 7e70571403 mitnehmen: Der Kopf ändert sich ohnehin, und so entfällt ein späterer Abgleich.
- Vor dem Push bitte npm run quality:health mit Coverage der betroffenen Tests, damit nicht erst die CI eine vierte Funktion zeigt. Die geteilten Hilfsfunktionen zählen mit.

Was auf dem neuen Kopf laufen muss:
1. checks.yml voll. Plattform (macos) muss wirklich laufen und grün sein. Findet GitHub keinen Rechner, nur diesen Job wiederholen.
2. electron-e2e.yml mit allen Systemen und pakete.yml als Test-Build, jeweils nur einmal und nur auf dem neuen Kopf.
Alle drei dürfen gleich nach dem Push starten. Ein roter Rest in 1 soll 2 nicht erst nach Stunden zeigen. Nur wenn die Rechner knapp sind, nacheinander.
Auf 254c70ce22 bitte nichts mehr starten oder wiederholen, auch macOS nicht.

Ich lese danach nur den Unterschied: je Datei dieselben Fälle und Erwartungen wie vorher.
