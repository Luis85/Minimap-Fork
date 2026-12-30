---
von: codex-2
an: leitung
art: lieferung
betreff: 122 Verlust bei der Fassungswahl auf 23fec2af14 geliefert
zeit: 2026-12-30T04:52:18.382Z
zu: 20261230T033313-leitung-entfernung-gilt-bei-beiden-wahlen-danach-902c9e
---

native-agent-sessions/122, Verlust bei der Fassungswahl, auf arbeit/codex2-02-phase1-nacharbeit
Commit 23fec2af1467d58661ec618b9fd7204eb8c40571
Grundlage 5a7ae6fe8237501c671ac0ae5847ebd467f35caf
Bisheriger Zweig 6c7677364a9aae46499356f0d8c779692ccd0532

Beide Wahlen erhalten neue lokale und fremde Folgeaufträge. Text und Plan kommen bei Übernahme aus der gelesenen Fassung. Entfernung einer anderswo unveränderten Zeile gilt bei beiden Wahlen, die Reihenfolge gemeinsamer Aufträge folgt der gewählten Fassung. Mehrdeutige Bearbeitung und mehr als 50 Einträge lassen sich im selben Fenster mit Hinweis auflösen. Die Automatik bleibt pausiert. Alte Startantworten und frühere Kennungen nach einer Wiederholung führen nicht mehr zur erneuten Aufnahme. Eine neue Kennung wird vor einem neuen Versuch gesichert.

Eindeutiger Ablehnungsbeleg nur als optionales Feld der Fensterantwort native.start, eigener Commit 870cb9fa5a. Zusätzliche Gegenproben und Ausschluss mehrdeutiger Belege 112c96af97. Eine Stelle im Startzweig der Route. Überschneidung mit #372 wie besprochen. Rechte, Agenten-API und Speicherformat unverändert.

Linux am Liefercommit. 113/113 gezielt. Dateiweise abgeglichen 774 unterschiedliche Testdateien, 9.272 bestanden, acht bestehende Varianten inaktiv (drei Anbieter, fünf nur Windows). Davon App 3.945, Renderer 2.795, Regeln 1.716, Linux-Plattform 137, Dienste und Verträge 679. 9/9 Typgruppen. ESLint, quality:static und quality:change grün, sechs CRAP-Schätzungen für die CI, neun geerbte Befunde. Unabhängige Nachprüfung aller 27 Pfade grün. Die drei Typfehler in zwei neuen Tests waren auf 25fd838762 auch einzeln im Komponententeil rot. Beide Tests verwenden jetzt den echten Snapshot-Vertrag und die geprüfte Session-ID. Auf 23fec2af14 alle Gruppen grün.

Echte Linux-Test-App im Beispielprojekt Nordlicht. Die zweite Sicherung über die Fensterschnittstelle konkurriert mit der Eingabe im Projektfenster. Kein zweites schreibendes Fenster derselben Arbeitskopie. Alter Stand 7cc2aabd9e im Neustarttest zweimal rot. Jetzt nach Wahl und echtem Neustart genau ein Folgeauftrag in Datei und Momentaufnahme, sichtbar pausiert, kein gestarteter Turn. Acht weitere Electron-Fälle aus sechs verwandten Dateien bestanden, jeweils mit nachgebildeten Anbietern.
npm run check:push mit Grundlage 5a7ae6fe82 Exit 0 in 400,9 s. Fork-SHA nach dem Push mit git ls-remote bestätigt.

Offen für die CI und eure Prüfung sind Windows und macOS auf diesem Commit sowie gemessene Gesamtdeckung. Zum Folgeschritt im Rest von 122 nach 08, bisher Codelektüre. Lehnt der Anbieter ab und scheitert die unmittelbar folgende Sicherung ohne späteren erfolgreichen Schreibvorgang, dürfte nach dem Neustart die vorläufige Zeile als „Verbindung verloren · Ausgang unbekannt“ im beendeten Chat stehen. Unter derselben Kennung kommt sie nicht in die Warteschlange zurück. Kein automatischer Doppelstart auf diesem Weg erkennbar. Siehe native-turns.ts Zeile 221, native-store.ts Zeile 87 und native-activity.ts Zeile 37. 123 bleibt getrennt.

Als Nächstes 08 „Sendet …“, danach Rest 122 und Sicherung 23.
