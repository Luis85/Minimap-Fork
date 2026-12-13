# Agent Inbox V2 · Übergabe zur Prüfung

13.12.2026 · [Baufolge](inbox-v2-bau.md) · [Entscheidungen](agent-inbox-v2.md) · [Architektur](../../../docs/adr/0020-ein-koordinator-je-agent-inbox.md) · [MCP einrichten](../../../docs/agents/agent-inbox-v2-mcp.md) · [Messwerte und Matrix](../research/agent-inbox-v2/39-matrix.md)

Ausgangspunkt `e31303e0`, geprüfter Stand `4a3b1acca` auf `codex/agent-inbox-v2-build`. Die Änderungen bleiben lokal. Die Inbox verarbeitet abgeschlossene Markdown-Publikationen. Externe Agenten können über ein freigegebenes MCP-Postfach teilnehmen. Die Zuordnung laufender interaktiver Sessions und der native Codex-Adapter bleiben ausgeklammert.

## Status und nächste Prüfung

28 Tickets sind in der Prüfspalte, keines davon ist geschlossen. Bei 20 und 39 stehen Freigabeprüfungen aus. Für den Weiterbau galten Q202 und Q203. 12, 13, 15 und 17 blieben unverändert. 17 wartet weiter auf den externen Pilot und release/07. Vor dem Zusammenführen die Tickets einzeln prüfen.

- **20** · Start des gepackten macOS-arm64-Programms ohne installiertes Node prüfen.
- **39** · Die Interoperabilitätsmatrix auf macOS wiederholen, Laufzeiten erheben und die zehn Aufgaben mit einer Person durchführen. Tastatur, NVDA und VoiceOver am Zielsystem prüfen. Die Windows-Latenz- und Leerlaufziele sind nur zum Teil erreicht.
- **Manuelle Systemprüfung** · Systemleiste, Sperrbildschirm, Schließen des letzten Fensters und Notstopp auf den Zielsystemen testen. Der Notstopp erfasst nur von Minimap verwaltete Ausführungen. Der optionale Hintergrundbetrieb startet erst nach dem Öffnen einer bestätigten Umgebung. Linux ist experimentell.

## Prüfprotokoll

| Prüfung | Ergebnis |
| --- | --- |
| `npm run check` | Bestanden, 773 Testdateien, 8.694 Tests bestanden, 34 ausgelassen. Build, Einstiegsbudget und Qualitätsprüfung bestanden. |
| `npm run quality:change -- --base e31303e0` | Bestanden. Keine neuen Befunde. Die fünf Hinweise in utilities.css sind geerbt. |
| `npm run build:e2e` und `node tests/e2e/run.mjs --stage=fake` | 213 von 213 bestanden. Keine echte Provider-Ausführung. |
| Oberfläche | 18 Aufnahmen in Deutsch und Englisch, Desktop und schmale Ansicht. Vier zusätzliche Prüfungen für Auswahl, Filter, Dichte, Fokus und Positionen bestanden. |
| `npm run build:win` | Windows x64, entpackt, unsigniert. Vier SDK-Fälle gegen `resources/bin/minimap-inbox.exe` mit isoliertem Profil bestanden. |
| Windows-Interoperabilität | Bei der Bauentscheidung 172 Tests bestanden, ein echter CLI-Fall ausgelassen. Nach dem Review wurden Übergabe, Berechtigungen und Herkunft mit zusätzlichen Gegenproben geprüft. |
| Leistung | 100 Unterhaltungen, 10.000 Nachrichten, 20 warme Werte je Messung. [Alle Reihen samt Abbruch und Zielvergleich](../research/agent-inbox-v2/39-matrix.md). |

Seit dem vollständigen Fake-Lauf auf `a09e0f410` änderten sich ausschließlich Prüfszenarien, Nachweise und Testcode. Der Anwendungsstand der abschließenden Build- und Qualitätsprüfung ist identisch. Bei den ersten Läufen traten Zeitüberschreitungen unter Last und echte Integrationsfehler auf. Der Workspace-Umschalter und das Starten der Absturz-Fixture ließen sich bereits auf der Basis sporadisch reproduzieren. Der erste vollständige Fake-Lauf ergab 199 bestandene und 14 fehlgeschlagene Fälle. Nach Korrekturen und Wiederholung verblieb kein Fehler. Details stehen bei den betroffenen Tickets.

## Review und Nachbesserung

Die drei unabhängigen Prüfungen betrafen die Kriterien, das Zusammenspiel und die Projektregeln. Die Nachprüfung erfasst unter anderem die Kürzung desselben Journals, den Wechsel des Besitzers bei laufendem Client, Änderungen von Rollen im Repository, abgelaufene Ansprüche, unterbrochene Belege, getrennte Entwürfe und passive Antworten. Die Bestätigung eines unklaren Arbeitsendes erfordert eine menschliche Entscheidung. Die Prüfliste für feste Texte enthält eine eng begrenzte Ausnahme für das Node-Schlüsselformat `der` in `inbox-key-format.ts`. Die Erkennung selbst und alle Qualitätsgrenzen sind unverändert.

## Tickets und Hauptcommits

Die verlinkten Tickets enthalten die einzelnen Kriterien und Prüfbefunde. Die Tabelle nennt die fachlichen Hauptcommits. Gemeinsame Änderungen an mehreren Tickets sind außerdem in der Git-Historie enthalten. Alle Autoren arbeiteten mit Codex in getrennten Arbeitskopien.

| Welle | Ticket | Stand | Autor | Hauptcommits |
| --- | --- | --- | --- | --- |
| Versuch | [20 · MCP ausliefern](../issues/20-v2-mcp-ausliefern.md) | Offen | Codex | `37a5b791` |
| Versuch | [21 · Identität und Widerruf prüfen](../issues/21-v2-identitaet-und-widerruf-pruefen.md) | Nachprüfen | Codex | `f980369b` |
| Versuch | [22 · Journalbesitz erproben](../issues/22-v2-journalbesitz-erproben.md) | Nachprüfen | Codex | `11370e09` |
| Versuch | [23 · Gemeinsamen Inbox-Stamm ermitteln](../issues/23-v2-gemeinsamen-inbox-stamm-ermitteln.md) | Nachprüfen | Codex | `89ef670c` |
| Versuch | [24 · Offline-Herkunft unterscheiden](../issues/24-v2-offline-herkunft-unterscheiden.md) | Nachprüfen | Codex | `c7f19388` |
| Versuch | [25 · Suchindex vermessen](../issues/25-v2-suchindex-vermessen.md) | Nachprüfen | Codex | `c5b57846` |
| Versuch | [26 · Providerübergreifende Teilnahme erproben](../issues/26-v2-provideruebergreifende-teilnahme-erproben.md) | Nachprüfen | Codex | `d5ffaae8` |
| 1 | [27 · Gemeinsamen Protokollkern und Migration bauen](../issues/27-v2-gemeinsamen-protokollkern-und-migration-bauen.md) | Nachprüfen | Codex | `eedeb7fe`, `64bc0b5e`, `b1551bb4`, `21914b88`, `be39105d` |
| 2 | [28 · Koordinator und Offline-Abgleich bauen](../issues/28-v2-koordinator-und-offline-abgleich-bauen.md) | Nachprüfen | Codex | `41842553e`, `7558bc20e`, `fc4291a0f`, `3fef8d19d`, `40ca62576` |
| 2 | [29 · Identitäten und lokale Rechte binden](../issues/29-v2-identitaeten-und-lokale-rechte-binden.md) | Nachprüfen | Codex | `0edc259eb`, `bbca5a928`, `b00e8b2c2`, `912350b2f`, `9c9cba861` |
| 2 | [35 · Inbox-Navigation und Lesestand](../issues/35-v2-inbox-navigation-und-lesestand.md) | Nachprüfen | Codex | `74c20419d`, `d56f73f57`, `5e63339af`, `8dc93b923`, `1d2eb60f0` |
| 3 | [16 · Vertagen und Suche im Inhalt (P1)](../issues/16-snooze-und-volltextsuche.md) | Nachprüfen | Codex | `73cb26144`, `ff37acb31`, `8a6102202` |
| 3 | [30 · Zustellung, Anspruch und Ergebnis koordinieren](../issues/30-v2-zustellung-anspruch-und-ergebnis-koordinieren.md) | Nachprüfen | Codex | `fb9c3c86d`, `20b8dff4e`, `c5f35e07f`, `ccad590ce`, `052774378` |
| 4 | [31 · Lokalen MCP-Server bereitstellen](../issues/31-v2-lokalen-mcp-server-bereitstellen.md) | Nachprüfen | Codex | `1b501fbdc`, `e72d44de0`, `0fb2d9fb6`, `51e48b8ed`, `93bc474bd` |
| 4 | [36 · Verlauf und Nachrichteneditor](../issues/36-v2-verlauf-und-nachrichteneditor.md) | Nachprüfen | Codex | `7fc808df7`, `0ba3cb872`, `e99cd3d5f`, `06c51482f`, `d0d50e6b2` |
| 5 | [32 · Verwaltete Ausführungen anbinden](../issues/32-v2-verwaltete-ausfuehrungen-anbinden.md) | Nachprüfen | Codex | `2e264e9ec`, `87c1b85c4`, `83e5726c2`, `affb09585`, `5264ff859` |
| 5 | [33 · Portablen Skill und Einrichtung anbieten](../issues/33-v2-portablen-skill-und-einrichtung-anbieten.md) | Nachprüfen | Codex | `1f473666f`, `9895b5bd5`, `dea19388a`, `8f0c64db6`, `92611ae3c` |
| 5 | [37 · Aktionswarteschlange und Entscheidungen](../issues/37-v2-aktionswarteschlange-und-entscheidungen.md) | Nachprüfen | Codex | `ac918e8b3`, `8ceb91b33`, `f422aceb5` |
| 5 | [38 · Diagnose und sichere Wiederherstellung](../issues/38-v2-diagnose-und-sichere-wiederherstellung.md) | Nachprüfen | Codex | `6e06624e1`, `71620f05e`, `2817a77f4`, `452ae99df`, `9f7994feb` |
| 6 | [34 · Agentenverzeichnis und Vorlagen](../issues/34-v2-agentenverzeichnis-und-vorlagen.md) | Nachprüfen | Codex | `7c2094917`, `039c75791`, `4b68a2184`, `cd217dcc7`, `f2a876d0a` |
| 7 | [39 · Interoperabilität und V2.0-Abnahme](../issues/39-v2-interoperabilitaet-und-v20-abnahme.md) | Offen | Codex | `6b4439d2e`, `b4c971a65`, `82745f3cf`, `c2e7fd0d4` |
| 8 | [40 · Aufträge und Neuzuweisung](../issues/40-v2-auftraege-und-neuzuweisung.md) | Nachprüfen | Codex | `a34a26c80`, `a17f64869`, `3c30bfc40`, `a056a925d`, `0f5611f00` |
| 8 | [43 · Teamvorlagen und Kontaktmatrix](../issues/43-v2-teamvorlagen-und-kontaktmatrix.md) | Nachprüfen | Codex | `bfc3427cf`, `8c80f8366` |
| 8 | [44 · Desktop-Hinweise und begrenztes Warten](../issues/44-v2-desktop-hinweise-und-begrenztes-warten.md) | Nachprüfen | Codex | `da4d30695`, `47471e798`, `22f9c20f5`, `cf1d46c37` |
| 8 | [45 · Verwaltete Artefakte](../issues/45-v2-verwaltete-artefakte.md) | Nachprüfen | Codex | `f92825cb0`, `5555cb320`, `e1f2bc810`, `a6f78fea9` |
| 8 | [46 · Organisation und Rückkehrübersicht](../issues/46-v2-organisation-und-rueckkehruebersicht.md) | Nachprüfen | Codex | `5cae36932`, `ba743b56b` |
| 8 | [47 · Austausch und globale Vorlagen](../issues/47-v2-austausch-und-globale-vorlagen.md) | Nachprüfen | Codex | `f823d5a89`, `8e7932adc`, `3318617e3` |
| 9 | [41 · Fortsetzungen und parallele Delegation](../issues/41-v2-fortsetzungen-und-parallele-delegation.md) | Nachprüfen | Codex | `fcf739517`, `730c977fa`, `7823c166f`, `64b0953d0`, `ce7a09833` |
| 10 | [42 · Aktivitätsketten und Ausführungsgrenzen](../issues/42-v2-aktivitaetsketten-und-ausfuehrungsgrenzen.md) | Nachprüfen | Codex | `c23d7f463`, `1870f13a4`, `832b7a2bb`, `254d2cf74`, `1c82f2faf` |
| 11 | [48 · Optionaler Hintergrundbetrieb](../issues/48-v2-optionaler-hintergrundbetrieb.md) | Nachprüfen | Codex | `8e205b112`, `5609e12e7`, `5881ce893`, `331063d8c` |
