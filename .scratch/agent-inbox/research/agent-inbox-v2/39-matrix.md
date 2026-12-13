# 39 · Interoperabilität der Agent Inbox

Übersicht für [Ticket 39](../../issues/39-v2-interoperabilitaet-und-v20-abnahme.md) und die [Systemprüfung](../../specs/inbox-v2-lieferplan.md#leitfall-und-systemprüfung). Q203 trennt die Bauentscheidung nach der Windows-Prüfung von der Freigabe auf beiden Plattformen.

## Windows x64, 12. Dezember 2026

Der ergänzende Lauf im eigenen Arbeitsbaum mit Node 24.20.0 bestand alle drei Fälle aus [interoperability.test.ts](../../../../tests/unit/main/agent-inbox/interoperability.test.ts). Laufzeit der Tests 35,122 Sekunden. Der erste Lauf fand eine fehlende Herkunftsangabe im Postfach. Der zweite Lauf prüfte nach der Korrektur auch eine geänderte Datei. Die Laufzeit des Testprogramms enthält Auf- und Abbau. Für die Latenzziele des Messplans ist eine gesonderte Messreihe nötig.

| Weg | Geprüftes Verhalten |
|---|---|
| Direkte Markdown-Datei → Postfach | Eine neue lokale Datei erscheint passiv. Der Dienst kennzeichnet eine durch das Publikationsjournal belegte Nachricht als verifiziert und eine nachträglich veränderte Nachricht als unbekannt. Kein Anspruch, kein Start. |
| Mensch → externes Postfach | Der Schreibweg der App veröffentlicht. Derselbe Client verbindet sich mit eigenem Schlüsselnachweis vor und nach Arbeitsbeginn erneut. Derselbe Schlüssel für Übernahme und Antwort erzeugt jeweils nur eine Wirkung. Das Ergebnis schließt den Auftrag gesondert ab. |
| Verwalteter Agent → externes Postfach → verwalteter Agent | Der erste verwaltete Prüflauf delegiert an das Postfach. Der externe Teilnehmer übernimmt, beginnt, antwortet und bestätigt. Die Rückgabe erreicht den Prüfer, dessen Ergebnis im Postfach ankommt. Zwei verschiedene Ausführungs-IDs, kein dritter Start nach erneutem Einlesen. |

Alle drei Fälle nutzen echte lokale Dateien, ein isoliertes Benutzerverzeichnis und die signierte lokale Verbindung zum MCP-Befehlshandler. Die Aufrufe erfolgen direkt über diese Verbindung. Das [separate SDK-Szenario über stdio](../../../../tests/unit/main/app/inbox-stdio.test.ts) deckt den Clienttransport und den Leitfall Q174 ab. Die verwalteten Turns verwenden einen Ersatzprovider. Keine Live-Provider und keine Änderungen an der Benutzerkonfiguration.

## Zuordnung der Gegenproben

Die Tabelle benennt die ausführbaren Nachweise für den integrierten Lauf. Dessen Ergebnis und Abweichungen stehen unter „Comments“ im Ticket. Die drei oben protokollierten Fälle allein reichen für die Bauentscheidung nicht aus.

| Risiko | Test und Beobachtungskriterium |
|---|---|
| Doppelte Publikation, abgebrochener Schreibvorgang, falscher Hash | [publication.test.ts](../../../../tests/unit/main/agent-inbox/publication.test.ts) prüft Parallelaufrufe und Wiederanlauf nach geschriebenen Metadaten oder verlorener Abschlussquittung. Keine zweite Nachricht und kein Überschreiben. |
| Automatischer Start gegen Postfach, parallele Übernahme, veraltete Revision | [claims.test.ts](../../../../tests/unit/main/agent-inbox/claims.test.ts) und [dispatch.test.ts](../../../../tests/unit/main/agent-inbox/dispatch.test.ts) erwarten genau einen Gewinner. Ein übernommener Auftrag startet keinen automatischen Turn. |
| Ablauf vor und nach Beginn, verlorene Bestätigung | [claims.test.ts](../../../../tests/unit/main/agent-inbox/claims.test.ts) unterscheidet erneute Freigabe, unklaren Ausgang und bereits nachweisbares Ergebnis. Die Empfangsbestätigung beendet keine Arbeit. |
| Verbindungsverlust, Wiederverbindung, neue Identität | [interoperability.test.ts](../../../../tests/unit/main/agent-inbox/interoperability.test.ts) trennt zweimal die Verbindung, [mcp.test.ts](../../../../tests/unit/main/agent-inbox/mcp.test.ts) prüft den erneuten Nachweis derselben Identität, fremde Postfächer und Cursor. |
| Widerruf, Ablauf, gewechselter Anbieter, unzulässige Ziele | [access.test.ts](../../../../tests/unit/main/agent-inbox/access.test.ts) prüft erneut gelesene lokale Rechte, Identität, Laufzeit und Änderungsvorschau. [publication.test.ts](../../../../tests/unit/main/agent-inbox/publication.test.ts) widerruft während einer Reservierung. |
| Versionswechsel und Wiederanlauf | [migration.test.ts](../../../../tests/unit/main/agent-inbox/migration.test.ts) und [protocol.test.ts](../../../../tests/unit/main/agent-inbox/protocol.test.ts) prüfen versionierte Dateien, Sicherung und unterbrochene Bestätigung. V1 bleibt lesbar, unbekannte Versionen starten keine Zustellung. |
| Fremder Worktree, Branchwechsel, Journalverlust, Betrieb ohne Desktop | [coordinator.test.ts](../../../../tests/unit/main/agent-inbox/coordinator.test.ts) prüft Git-Gegenverweise, wechselnde Checkouts, Offline-Belege, verlorene Journale und konkurrierende Besitzer. Die Worktree-Liste ist kontrolliert vorgegeben. [Versuch 23](23-inbox-stamm.md) ergänzt die Git-Prüfung. |
| Unbeabsichtigte Ausführung durch Wiederherstellung | [diagnosis.test.ts](../../../../tests/unit/main/agent-inbox/diagnosis.test.ts) prüft die Trennung von Diagnose, Abgleich und Suchindex vom Zusteller sowie den bereinigten Export. |
| Rechte des verwalteten Prozesses | [turns.test.ts](../../../../tests/unit/main/adapters/claude-provider/turns.test.ts), [dispatch.test.ts](../../../../tests/unit/main/agent-inbox/dispatch.test.ts) und [managed-context.test.ts](../../../../tests/unit/main/agent-inbox/managed-context.test.ts) prüfen den Einmalnachweis, die Schreibreservierung und den begrenzten Kontext mit Ersatz-CLI. |

## Integrierter Lauf

Im Projektstamm mit installierten Abhängigkeiten und ausgeschalteten Live-Proben ausführen.

~~~powershell
$env:VITEST_MAX_WORKERS='1'
node node_modules/vitest/vitest.mjs run --project node --maxWorkers=1 tests/unit/main/agent-inbox tests/unit/main/app/inbox-stdio.test.ts tests/unit/main/adapters/claude-provider/turns.test.ts
~~~

Bei großen Beständen sind wiederholte Vollscans vor Zustellung und Übernahme sowie das wiederholte Einlesen des Anspruchsjournals je Ziel ein mögliches Latenzrisiko. Ohne die 20 Einzelmessungen je Latenz und den Lastbestand lassen sich daraus keine p95-Werte ableiten. Die macOS-Matrix und die zehn Aufgaben der persönlichen Bedienprobe bleiben separate Freigabekriterien.

## Windows-Nachweis auf 2640068f2

Am 12.12.2026 bestanden im integrierten Stand alle 27 ausgewählten Testdateien mit 172 bestandenen Tests in 370,46 s. Ausschließlich der echte CLI-Test blieb ohne Opt-in ausgelassen. Lokales Protokoll im Arbeitsbaum `v2-interop-windows.log`. Dies umfasst beide Q174-Proben über getrennte stdio-Prozesse. Der Leitfall liefert das Ergebnis an den ursprünglichen Auftraggeber und erhält die Markdown-Historie. Eine kopierte Frage ohne passenden Beleg kann den Rückweg nicht ändern.

## Messung mit 10.000 Nachrichten

Erster Lauf auf 2640068f2 unter Windows x64, bestehende Verbindung, 100 Unterhaltungen. [Rohdaten](39-mcp-windows-vorher.json). Die erste Agentensuche dauerte 131,19 ms. Die erste Publikation endete nach 30.026,14 ms mit `unavailable`. Danach scheiterten alle 20 Paare auf der Verbindung. Ein p95 lässt sich daraus nicht ableiten. Das Testprogramm protokolliert auch bei Abbrüchen und bewertet die Messziele nicht durch seinen Exitcode.

## Windows-Nachmessung auf 16c7c58e7

Erneut 100 Unterhaltungen mit je 100 Nachrichten. Derselbe Rechner und dasselbe Zeitlimit, unter paralleler Entwicklungsarbeit. [Einzelwerte](39-mcp-windows-nachher.json). Beide kalten Aufrufe und alle 40 warmen Aufrufe lieferten Ergebnisse. Das Vorlesen aller Nachrichten vor einer Publikation entfällt. Die Prüfung umfasst die Zielunterhaltung, Dateinamen zur Duplikaterkennung, die aktuellen Rechte und die Belege im lokalen Journal.

| Operation | Kalt | Warm p95 (20 Proben, Nearest Rank) | Ziel |
| --- | ---: | ---: | ---: |
| Agentensuche | 1.055,46 ms | 413,16 ms | ≤ 100 ms |
| Publikation | 3.477,18 ms | 3.764,17 ms | ≤ 250 ms |

Beide Ziele verfehlt. Der Versuch belegt die zuverlässige Antwort in dieser Reihe, keine ausreichende Latenz. Die Nebenlast war nicht konstant. Der Einfluss der einzelnen Änderungen lässt sich daher nicht beziffern.

## Windows-Nachmessung auf e685bef79

Die zweite Überarbeitung bündelt die Prüfung der Dateinamen, liest für die Agentensuche einen Status ohne Schreibzugriff und prüft die Sichtbarkeit beim Publizieren erneut. Die Bindung an das Postfach und die Duplikatprüfung bleiben erhalten.

Derselbe Messaufbau, [Einzelwerte](39-mcp-windows-begrenzt.json). Die kalten Aufrufe und alle 40 warmen Aufrufe waren erfolgreich. Unter der vorhandenen Nebenlast liegt die Suche im Ziel, die Publikation weiterhin darüber.

| Operation | Kalt | Warm p95 (20 Proben, Nearest Rank) | Ziel |
| --- | ---: | ---: | ---: |
| Agentensuche | 90,81 ms | 81,18 ms | ≤ 100 ms |
| Publikation | 802,56 ms | 974,42 ms | ≤ 250 ms |

Zum Wiederholen im Projektstamm in PowerShell mit dem isolierten Testprofil:

~~~powershell
$env:INBOX_MEASURE_MCP = Join-Path $PWD 'mcp-39.json'
try {
  node node_modules/vitest/vitest.mjs run --maxWorkers=1 --project node tests/unit/main/app/inbox-stdio.test.ts -t 'misst MCP-Entdeckung'
} finally {
  Remove-Item Env:INBOX_MEASURE_MCP
}
~~~

## Windows · Desktop mit 10.000 Nachrichten

Der [erste Anlauf](39-desktop-windows-abbruch.json) brach beim Klicken auf den noch gesperrten Reiter ab. Die Prüfung wartet jetzt innerhalb der bestehenden Zeitgrenze auf den vollständigen Bestand und die bedienbare Navigation. Der Startzeitpunkt der Messung bleibt unverändert.

Der [vollständige Lauf](39-desktop-windows.json) am 12.12.2026 auf fd45b7abd maß je 20 Bedienungen mit zwei zusätzlichen Animationsbildern pro Probe. Der Rechner führte weitere Arbeiten aus. Die erste Bestandsaufnahme brauchte 103.537 ms nach 15.902 ms für den Aufbau der Testdaten. Die erste Suche einschließlich der lokalen Projektion brauchte anschließend 857 ms. Diese Zeit enthält die Ersterfassung der Dateien nicht.

| Vorgang | Ergebnis | Ziel |
| --- | ---: | ---: |
| Erneut öffnen, p95 | 781 ms | ≤ 300 ms |
| Wechsel, p95 | 951 ms | ≤ 100 ms |
| Suche, p95 | 683 ms | ≤ 150 ms |
| Veröffentlichung bis zur Anzeige, p95 | 2.659 ms | ≤ 500 ms |
| Leerlauf, Mittelwert | 4,87 % | < 1 % |

Alle Zeitreihen sind vollständig. Die gemessenen Bedienzeiten und der Leerlauf überschreiten die Ziele. Das ist eine eigene Abnahmebedingung, unabhängig von der funktionalen Windows-Prüfung nach Q203.

## Windows · Nachprüfung des passiven Lesens auf a09e0f410

13.12.2026 · [Einzelwerte](39-desktop-windows-optimiert.json). Der Aufbau umfasst erneut 100 Unterhaltungen mit je 100 Nachrichten und 20 warme Bedienungen. Der Wächter verwendet nun den soeben validierten vollständigen Stand für passive, ungeänderte Bestände ohne Git. Eine Aktivierung erfordert weiterhin die aktuelle Prüfung. Der Test endete erfolgreich, beim Abbau beendete der Testtreiber die App nach einer Wartezeit von 15 Sekunden.

| Messwert | Vorher | Nachher | Ziel |
| --- | ---: | ---: | ---: |
| Grundbestand nach Aufbau der Testdaten | 103.537 ms | 78.241 ms | separat gemessen |
| Erste Suche nach Erfassung | 857 ms | 434 ms | ≤ 10.000 ms für Erstindex |
| Erneut öffnen, p95 | 781 ms | 331 ms | ≤ 300 ms |
| Wechsel, p95 | 951 ms | 434 ms | ≤ 100 ms |
| Suche, p95 | 683 ms | 379 ms | ≤ 150 ms |
| Veröffentlichung bis zur Anzeige, p95 | 2.659 ms | 2.421 ms | ≤ 500 ms |
| Leerlauf, Mittelwert | 4,87 % | 1,12 % | < 1 % |

Die Laufzeiten enthalten Bedienung über Playwright und zwei Animationsbilder. Die Nebenlast war nicht konstant. Aus der Dauer der ersten Suche allein lässt sich kein Erreichen des Ziels vom Öffnen bis zur Durchsuchbarkeit ableiten. Die vollständige Ersterfassung und die sichtbare Aktualisierung nach Dateipublikation bleiben die größten Hürden. Diese Reihe umfasst keine macOS-Werte und keine menschliche Bedienprobe.

## Abschlussmessung am 13.12.2026

Windows x64, gleiche Hardware und Datenmenge. Der [Desktoplauf](39-desktop-windows-abschluss.json) nutzte den Electron-Testaufbau mit Ersatzprovider. Der [MCP-Lauf](39-mcp-windows-paket.json) verwendete das Programm aus dem entpackten Windows-Paket, ein isoliertes Profil und den SDK-Client. Die Einrichtung der Verbindung zählt nicht zur Werkzeuglatenz. Die Serien wurden nacheinander ausgeführt, die Hintergrundlast ist nicht normiert. Frühere Läufe und der erste Abbruch bleiben oben dokumentiert.

| Messung | Ergebnis | Ziel | Befund |
| --- | ---: | ---: | --- |
| Öffnen mit Index, p95 | 285 ms | ≤ 300 ms | erreicht |
| Ersterfassung bis vollständiger Bestand | 65.786 ms | ≤ 10.000 ms bis durchsuchbar | verfehlt |
| Erster Suchaufruf danach | 315 ms | separat | kein Kaltstart |
| Wechsel, p95 | 366 ms | ≤ 100 ms | verfehlt |
| Suche, p95 | 300 ms | ≤ 150 ms | verfehlt |
| Publikation bis sichtbar, p95 | 1.551 ms | ≤ 500 ms | verfehlt |
| MCP-Publikation bis Beleg, p95 | 344,30 ms | ≤ 250 ms | verfehlt |
| Agentensuche über MCP, p95 | 55,73 ms | ≤ 100 ms | erreicht |
| Leerlauf, Mittelwert | 1,10 % | < 1 % | verfehlt |

Die erste MCP-Entdeckung dauerte 48,75 ms, die erste Publikation 309,49 ms. Die Desktop-Fixture benötigte 4.879 ms für die Testdaten. Die Folgewerte beruhen jeweils auf 20 Proben, einschließlich der Leerlaufmessung. Vor der Freigabe sind die verbleibenden Zeitüberschreitungen zu prüfen. Für macOS und die menschliche Bedienprobe fehlen noch Nachweise.

Im Projektstamm nach `npm run build:e2e` die Oberfläche und die Messreihe getrennt prüfen. Für MCP nach `npm run build:win` den vorigen Aufruf mit `INBOX_BINARY` auf `dist/win-unpacked/resources/bin/minimap-inbox.exe` als absolutem Pfad verwenden. Für die Ergebnisdatei einen neuen Pfad wählen.

~~~powershell
$env:MINIMAP_E2E_INBOX_BENCH = '1'
try {
  foreach ($filter in 'zeigt Inbox-Oberflächen','prüft Inbox-Navigation','misst Inbox-Dateipublikation') {
    $env:MINIMAP_E2E_GREP = $filter
    node tests/e2e/run.mjs --stage=fake
    if ($LASTEXITCODE -ne 0) { break }
  }
} finally {
  Remove-Item Env:MINIMAP_E2E_INBOX_BENCH,Env:MINIMAP_E2E_GREP
}
~~~
