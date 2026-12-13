# V2 · Lieferplan und Abnahme

[Entscheidungen](agent-inbox-v2.md) · [Vertrag](inbox-v2-vertrag.md) · [Prototyp](../prototype/agent-inbox-v2/README.md)

V2.0 liefert die asynchrone Basis einschließlich MCP und Suche. V2.1 ergänzt autonome Koordination. V2.2 ergänzt Organisation und optionalen Hintergrundbetrieb. Erst nach visueller Abnahme und den jeweiligen Spikes bauen. Zu jedem Spike gehören ein reproduzierbarer Versuch, Quellen, Entscheidung, Grenzen und bei dauerhaften Architekturfolgen ein ADR. Abhängigkeiten stehen in den Tickets.

12 wartet auf kosten/06, 13 auf always-on-agents/04 samt Schreibreservierung, 15 auf Plattform-, Screenreader- und Nutzerabnahme sowie 12 und 13. 17 bleibt bis release/07 gesperrt. Externe MCP-Teilnahme ist unabhängig vom nativen Codex-Adapter. Interaktive Sessions bleiben außerhalb.

## Abnahmematrix

| ID | Stufe und Ticket | Prüfszenario | Erwartung |
|---|---|---|---|
| V2-19 | [2.0 · Clickdummy V2 abnehmen](../issues/19-v2-clickdummy-v2-abnehmen.md) | Alle Szenarien lassen sich per Hash öffnen und zurücksetzen. | Q174 mit Simulator, Payload und Protokoll durchspielen und visuell abnehmen. |
| V2-20 | [2.0 · MCP ausliefern](../issues/20-v2-mcp-ausliefern.md) | Start aus gepacktem Windows- und macOS-Build ohne System-Node prüfen. | Pfadauflösung, Startdauer und Installationsweg mit Quellen festhalten. |
| V2-21 | [2.0 · Identität und Widerruf prüfen](../issues/21-v2-identitaet-und-widerruf-pruefen.md) | Zwei Clients mit getrennten Identitäten und Ablauf isoliert prüfen. | Widerruf, fremdes from und Rechteausweitung im Gegenversuch abweisen. |
| V2-22 | [2.0 · Journalbesitz erproben](../issues/22-v2-journalbesitz-erproben.md) | Desktop und zwei stdio-Clients konkurrieren um dieselbe Zustellung. | Nach Kill des Schreibers nur einen neuen Eigentümer und eine Ausführung nachweisen. |
| V2-23 | [2.0 · Gemeinsamen Inbox-Stamm ermitteln](../issues/23-v2-gemeinsamen-inbox-stamm-ermitteln.md) | Hauptordner, zwei Worktrees, verschobenen Stamm und unabhängiges Repo prüfen. | Bei Ausfall Diagnose zeigen und keine zweite Inbox erzeugen. |
| V2-24 | [2.0 · Offline-Herkunft unterscheiden](../issues/24-v2-offline-herkunft-unterscheiden.md) | Offline-Datei, MCP-Beleg und Branchimport mit gleichen Zeitstempeln vergleichen. | Bei unklarer Herkunft und Journalverlust keinen automatischen Start zulassen. |
| V2-25 | [2.0 · Suchindex vermessen](../issues/25-v2-suchindex-vermessen.md) | Indexaufbau, Wiederaufbau und p95 bei 10.000 Nachrichten messen. | Speicherbedarf und Suchlatenz für zwei lokale Strategien vergleichen. |
| V2-26 | [2.0 · Providerübergreifende Teilnahme erproben](../issues/26-v2-provideruebergreifende-teilnahme-erproben.md) | Zwei unabhängige Ersatzclients tauschen Auftrag und Ergebnis über MCP aus. | Postfachbetrieb ohne nativen Adapter und ohne interaktive Session belegen. |
| V2-27 | [2.0 · Gemeinsamen Protokollkern und Migration bauen](../issues/27-v2-gemeinsamen-protokollkern-und-migration-bauen.md) | V1-Fixtures bleiben lesbar, V2-Schemas und Beispiele werden gemeinsam validiert. | Abbruch, doppelter Schlüssel, falscher Hash und unbekannte Version erzeugen weder Überschreiben noch Zweitaktivierung. |
| V2-28 | [2.0 · Koordinator und Offline-Abgleich bauen](../issues/28-v2-koordinator-und-offline-abgleich-bauen.md) | Desktop und Clients teilen pro Stamm einen Schreiber und einen Abgleichpunkt. | Zwei Fenster, zwei Worktrees, Branchwechsel, Offline-Dateien und verlorenes Journal im Integrationstest abdecken. |
| V2-29 | [2.0 · Identitäten und lokale Rechte binden](../issues/29-v2-identitaeten-und-lokale-rechte-binden.md) | Registrierung, temporärer Ablauf, Widerruf und erneute Freigabe mit Diff prüfen. | Direkte Dateien bleiben lesbar und können weder Identität noch höhere Rechte erteilen. |
| V2-30 | [2.0 · Zustellung, Anspruch und Ergebnis koordinieren](../issues/30-v2-zustellung-anspruch-und-ergebnis-koordinieren.md) | MCP-Übernahme und automatischer Start schließen sich auch nach Neustart aus. | Abgelaufene Ansprüche vor und nach Arbeitsbeginn unterscheiden. Empfang schließt keinen Auftrag ab. |
| V2-31 | [2.0 · Lokalen MCP-Server bereitstellen](../issues/31-v2-lokalen-mcp-server-bereitstellen.md) | Alle V2.0-Werkzeuge aus dem Vertrag mit Cursor, Ergebnis und Ablehnungsgrund prüfen. | Offline-Beleg, fremde Identität und parallele Clients in isoliertem Profil testen. |
| V2-32 | [2.0 · Verwaltete Ausführungen anbinden](../issues/32-v2-verwaltete-ausfuehrungen-anbinden.md) | Nur freigegebene Inbox-Werkzeuge und begrenzten Kontext mit Ersatz-CLI nachweisen. | Unbekannte Startoptionen verweigern. Zentrale Schreibreservierung und unveränderte Provider-Konfiguration prüfen. |
| V2-33 | [2.0 · Portablen Skill und Einrichtung anbieten](../issues/33-v2-portablen-skill-und-einrichtung-anbieten.md) | Vorschau, Auswahl, erneute Einrichtung und Widerruf bewahren Nutzerdateien. | Skill demonstriert Datei- und MCP-Weg mit Abholung, Antwort, Eskalation und Prüfpunkten ohne Polling. |
| V2-34 | [2.0 · Agentenverzeichnis und Vorlagen](../issues/34-v2-agentenverzeichnis-und-vorlagen.md) | Alle sieben Vorlagen, Sortierung, Rechte, Anbieter und Verfügbarkeit im Verzeichnis prüfen. | Externes Postfach ohne native Ausführung anlegen. Neue Rechte erst nach lokaler Freigabe anwenden. |
| V2-35 | [2.0 · Inbox-Navigation und Lesestand](../issues/35-v2-inbox-navigation-und-lesestand.md) | Filter, Direktziele, Auswahl, Dichte, Fokus und Positionen bei vier Breiten prüfen. | Sichtbarkeit, Hintergrundfenster und Neustart dürfen keine ungesehenen Nachrichten quittieren. |
| V2-36 | [2.0 · Verlauf und Nachrichteneditor](../issues/36-v2-verlauf-und-nachrichteneditor.md) | Nur vollständige Publikationen anzeigen. Entwürfe, Antwortziele und Empfängerchips wiederherstellen. | Runden, pausierte Aktivierungen, Referenzen, Übergaben, Tastatur und Schreibfehler durchspielen. |
| V2-37 | [2.0 · Aktionswarteschlange und Entscheidungen](../issues/37-v2-aktionswarteschlange-und-entscheidungen.md) | Zwei Fragen desselben Threads getrennt beantworten, weitergeben, vertagen oder Rat einholen. | Keine Doppelzählung nach Neustart. Freitext und Delegation gewähren keine Systemrechte. |
| V2-38 | [2.0 · Diagnose und sichere Wiederherstellung](../issues/38-v2-diagnose-und-sichere-wiederherstellung.md) | Fehler, nicht verfügbare Anbieter, verwaiste Zustellung und beschädigtes Journal unterscheiden. | Abgleich, Indexaufbau und bereinigter Export lösen keine Ausführung aus. |
| V2-39 | [2.0 · Interoperabilität und V2.0-Abnahme](../issues/39-v2-interoperabilitaet-und-v20-abnahme.md) | Leitfall und gesamte Interoperabilitätsmatrix auf beiden Zielplattformen protokollieren. | Messwerte und zehn Aufgaben der Bedienprobe mit Befunden dokumentieren. |
| V2-40 | [2.1 · Aufträge und Neuzuweisung](../issues/40-v2-auftraege-und-neuzuweisung.md) | Auftrag anlegen, ablehnen, blockieren, zuweisen und zum Ursprung springen. | Keine zweite Ausführung bei unklarem Ausgang, keine automatische Ticketänderung. |
| V2-41 | [2.1 · Fortsetzungen und parallele Delegation](../issues/41-v2-fortsetzungen-und-parallele-delegation.md) | Alle, erstes und kein Ergebnis samt Neustart und doppelter Rückgabe testen. | Einmalige Fortsetzung und ruhendes Warten ohne Modellverbrauch nachweisen. |
| V2-42 | [2.1 · Aktivitätsketten und Ausführungsgrenzen](../issues/42-v2-aktivitaetsketten-und-ausfuehrungsgrenzen.md) | Kette über Threadgrenzen prüfen, pausieren, beenden und einzeln erweitern. | Wiederholung erkennen, vor Grenze warnen und unsicheren Stopp kenntlich machen. |
| V2-43 | [2.1 · Teamvorlagen und Kontaktmatrix](../issues/43-v2-teamvorlagen-und-kontaktmatrix.md) | Vorlage vor Anlegen bearbeiten, Beziehungen und Sackgassen anzeigen. | Selbstkontakt und ungenehmigte Rechteausweitung verhindern. |
| V2-44 | [2.1 · Desktop-Hinweise und begrenztes Warten](../issues/44-v2-desktop-hinweise-und-begrenztes-warten.md) | Hinweise standardmäßig aus, gebündelt und ohne vertraulichen Sperrbildschirmtext. | wait_for_reply endet bei Antwort, Frist oder Verbindungsverlust ohne Polling. |
| V2-45 | [2.1 · Verwaltete Artefakte](../issues/45-v2-verwaltete-artefakte.md) | Explizite Kopie unter artifacts mit Größenlimit und relativem Pfad nachweisen. | Symlinks nach außen und Ausführung verhindern. |
| V2-46 | [2.2 · Organisation und Rückkehrübersicht](../issues/46-v2-organisation-und-rueckkehruebersicht.md) | Labels und gespeicherte Filter wiederherstellen, Übersicht ohne Modellaufruf berechnen. | Automatik archiviert keine aktive, unsichere, angeheftete oder wartende Unterhaltung. |
| V2-47 | [2.2 · Austausch und globale Vorlagen](../issues/47-v2-austausch-und-globale-vorlagen.md) | Import als Historie, Export als Markdown oder Ordner, Konfliktvorschau und Sicherung prüfen. | Globale Vorlagen pro Umgebung aktivieren. Lokale Rechte und Geheimnisse bleiben lokal. |
| V2-48 | [2.2 · Optionaler Hintergrundbetrieb](../issues/48-v2-optionaler-hintergrundbetrieb.md) | Ohne Opt-in keine Ausführung nach Schließen des letzten Fensters. | Mit Opt-in Systemstatus, Notstopp und Wiederanlauf mit isoliertem Ersatzprovider nachweisen. |
| V2-16 | [2.0 · Vertagen und Suche](../issues/16-snooze-und-volltextsuche.md) | Fälligkeit nach Neustart, Suche nach Inhalt und Ticket. | Ein Treffer, ein fälliger Eintrag, keine Ausführung. |

## Leitfall und Systemprüfung

Q174 in frischem Projekt: Architektur und Reviewer aus Vorlagen anlegen, fremden MCP-Client zulassen, Reviewer über Fähigkeit finden, Auftrag senden, genau einen verwalteten Turn starten, menschliche Entscheidung veröffentlichen und beantworten, Ergebnis über externes Postfach abholen und die gesamte Historie im Texteditor nachvollziehen. Zusätzlich umgekehrten Weg von direktem Markdown zum Postfach, Mensch zu extern, verwaltet zu extern zu verwaltet prüfen. Unterbrechungen mit doppelter Veröffentlichung, konkurrierender Übernahme, abgelaufenem Anspruch, Verbindungsverlust vor und nach Beginn, Neustart, Entzug, Versionswechsel und fremdem Worktree wiederholen. Keine doppelte Wirkung und keine Rechteausweitung. Nur Ersatzprovider, Live-Proben ausschließlich nach Opt-in.

## Messplan

Windows x64 und macOS arm64 separat. Betriebssystem, CPU, Speicher, Node, Build und Datenträger dokumentieren. Mit 100 Unterhaltungen und 10.000 Nachrichten jeweils Kaltstart und warmen Lauf trennen. 20 Stichproben je Latenz, p95 per Nearest Rank, alle Werte einschließlich Abbrüchen aufbewahren. [Windows-Messwerte und verbleibende Prüfungen](../research/agent-inbox-v2/39-matrix.md).

| Messung | Ziel |
|---|---|
| Öffnen mit Index bis nutzbar | ≤ 300 ms |
| Erstindex bis durchsuchbar | ≤ 10 s |
| Publikation bis sichtbarer Text | ≤ 500 ms p95 |
| Suche bis sichtbare Treffer | ≤ 150 ms p95 |
| Wechsel bis lesbarer Verlauf | ≤ 100 ms p95 |
| MCP-Publikation bis Beleg | ≤ 250 ms p95 |
| MCP-Entdeckung bis Liste | ≤ 100 ms p95 |
| Leerlauf ohne aktive Turns | < 1 % CPU auf Referenzgerät |

## Bedienprobe

Ohne Einführung durchführen. Pro Aufgabe Erfolg, Zeit, Irrwege, erwartete und tatsächliche Aktivierungen, Hilfebedarf und anonymisierte Beobachtung erfassen. Separat mit Tastatur, NVDA und VoiceOver prüfen. Befunde priorisieren und als Ticket oder begründete Ablehnung dokumentieren.

1. Reviewer aus Vorlage anlegen.
2. Externen Agenten verbinden.
3. Auftrag senden.
4. Zuständigkeit feststellen.
5. Entscheidung finden und beantworten.
6. Frage vertagen und wiederfinden.
7. Fehlerursache erklären.
8. Empfang und Verarbeitung unterscheiden.
9. Auslöser einer Kette bestimmen.
10. Weitere autonome Starts sicher stoppen.
