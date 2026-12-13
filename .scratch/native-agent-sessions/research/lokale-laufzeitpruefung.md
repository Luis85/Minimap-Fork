# Lokale Laufzeitprüfung der Agenten-Sessions

Stand 12. Dezember 2026, Windows x64. Keine Anmeldung, kein produktives Profil, kein Modellaufruf mit einem echten Konto.

## Codex

Die Probe verwendet die installierte CLI 0.175.0, startet den App Server mit einem eigenen temporären Profil und ersetzt nur die Modellantworten durch einen lokalen HTTP-Server. Er liefert festgelegte Werkzeugaufrufe und bekommt keine Anmeldedaten des Nutzers. Alle Änderungen betreffen einen temporären Testordner und dessen Kontroll-Datei.

```powershell
$env:MINIMAP_LOCAL_CODEX = '1'
try {
  npx vitest run --maxWorkers=1 tests/unit/main/adapters/codex/local-runtime.test.ts
} finally {
  Remove-Item Env:MINIMAP_LOCAL_CODEX
}
```

| Fall | Nachweis |
| --- | --- |
| Nur lesen | Die Testdatei bleibt bei einem Änderungsversuch unverändert. |
| Arbeitsordner | Die Datei im Ordner ändert sich, das Werkzeug meldet den Abschluss. Die benachbarte Kontroll-Datei bleibt unverändert. |
| Befehl ablehnen | Der App Server meldet die Ablehnung. |
| Befehl einmal erlauben | Das Testprogramm liefert den vorgegebenen Marker und Exit-Code 0. |
| Datei ablehnen und danach einmal erlauben | Erst die zweite Anfrage mit eigener Entscheidung verändert den Inhalt. |

Zusätzlich bestätigte die separate Probe `probe.mjs --sandbox-only` die Grenzen von `command/exec` mit Positivkontrolle. Nur die Testkonfiguration meldet den qualifizierten Schreibzugriff. Kein Schalter in der Oberfläche oder in der Umgebung des Produktivbetriebs schaltet diese Profile frei. Die Paketabnahme mit berechtigtem Abo nach Ticket 13 steht weiterhin aus.

## Claude Code

Der Adapter ruft das unveränderte installierte Programm über den vorhandenen CLI-Port auf. Die Anmeldung verbleibt bei Claude Code. Minimap liest den Status der CLI und bindet einen pseudonymen Kontoschlüssel an die Session. Es gibt keinen Browser-Callback, Logout oder Token-Speicher für Claude in Minimap. Die Vorschau erfordert einen erkannten direkten Claude.ai-Zugang. Bei abweichendem oder unklarem Status startet sie keinen Auftrag. Die Abrechnung einschließlich möglicher zusätzlicher Nutzung bestimmt das Konto bei Claude. Minimap verkauft oder vermittelt keine Kontingente.

Im lokalen Test kam die CLI 2.1.346 nur für Version und Hilfe zum Einsatz. Tests mit synthetischer CLI-Ausgabe prüfen das Streaming, den Abbruch, die Kontobindung, erneute Aufträge, fremde Session-IDs, fehlende Berechtigungen und die Trennung von Anmeldung und Chat. Ein realer Abo-Auftrag, unterstützte Kontotypen und die Abnahme weiterer Plattformen sind offen. Keine Freigabe für Code-Arbeit. Der normale Terminalweg bleibt unverändert.

Für die Verteilung sind die [Bedingungen für das Einbinden von Claude Code](https://code.claude.com/docs/en/legal-and-compliance) und die [CLI-Referenz](https://code.claude.com/docs/en/cli-reference) maßgeblich. Eine Bestätigung der anwendbaren Vertriebsbedingungen und der tatsächlichen Abrechnung ist kein Ergebnis dieses lokalen Tests. Ticket 15 bleibt offen.
