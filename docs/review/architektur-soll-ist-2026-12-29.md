# Architektur: Soll und Ist

Stand 29. Dezember 2026, auf `29965edfef`. Umfang: ganzer Abschnitt „Zielarchitektur“, vor allem die 33 Regeln ohne vollständige Prüfung. Letzte Prüfung: [23. Dezember 2026](architektur-soll-ist-2026-12-23.md).

## Ergebnis

Die geprüften Grenzen halten, die ungeprüften geben nach. fallow meldet keine verbotene Richtung und keinen Kreis. Dagegen importiert die Domäne heute aus 114 Dateien den Vertrag, vor vier Tagen waren es 83. Am wichtigsten ist der erste Treiber: Das Register der Sessions vergisst eigene Chats, und „Fortsetzen“ gibt eine unklare Session frei, ohne den alten Prozess zu prüfen. Beides hat ein Ticket; sessions/104 sollte zuerst kommen.

| Ebene | Regeln | Hält | Abweichung | Fehlt noch | Nicht geprüft |
| --- | --- | --- | --- | --- | --- |
| 1 Umfeld | 6 | 0 | 0 | 2 | 4 |
| 2 Prozesse | 13 | 1 | 0 | 2 | 10 |
| 3 Schichten | 8 | 2 | 4 | 0 | 2 |
| 4 Querschnitte | 41 | 5 | 3 | 10 | 23 |

„Hält“ heißt hier: selbst nachgelesen oder das Werkzeug dazu in dieser Prüfung laufen lassen. Regeln, deren Werkzeug hier nicht lief, stehen unter „Nicht geprüft“. „Fehlt noch“ heißt: geplant und nicht gebaut, kein Fehler im Code.

## Befunde

| Nr. | Art | Soll | Ist, mit Datei und Zeile | Beleg | Ticket |
| --- | --- | --- | --- | --- | --- |
| 1 | Abweichung | Eigene Chats bleiben, bis der Nutzer sie löscht (ADR 0066, E374) | Ab 500 beendeten Einträgen entfernt das Register die ältesten, auch eigene (`src/main/sessions/session-retention.ts:16`, benutzt in `stored-rows.ts:106`). Herkunft und Konto am Eintrag gehen verloren, das Gespräch beim Anbieter bleibt | gemessen: Probe mit 501 eigenen Einträgen | [sessions/104](../../.scratch/sessions/issues/104-eigene-chats-bleiben-bis-der-nutzer-sie-loescht.md) |
| 2 | Abweichung | Je Session schreibt höchstens einer | Nach einem Absturz ist eine native Session unklar und gesperrt. Mit dem Ja des Nutzers gibt `confirmLost` sie frei, ohne Prozessnummer oder Startzeit zu prüfen (`src/main/providers/ownership.ts:107`, gerufen aus `ipc/routes/native.ts:287`). Lebt der alte Prozess noch, sind zwei Schreiber möglich | nachgelesen; der Fall mit lebendem Prozess ist nicht nachgestellt | [sessions/108](../../.scratch/sessions/issues/108-fortsetzen-anhalten-und-klaeren-im-session-dienst.md) |
| 3 | Fehlt noch | Nur der Session-Dienst schreibt ins Register; der Eintrag ist gespeichert, bevor ein Prozess entsteht | Acht Dateien schreiben. Gespeichert wird erst im nächsten Microtask, ein Fehler steht nur im Protokoll (`session-register.ts`, `flush` und `schedule`). `session-links.ts` schreibt als Zweiter in dieselbe Datei | nachgelesen | [sessions/103](../../.scratch/sessions/issues/103-regel-kein-neuer-weg-am-session-dienst-vorbei.md), 99, 105 bis 109 |
| 4 | Abweichung | Der Vertrag baut auf der Domäne auf, nicht umgekehrt | 114 Dateien importieren in Gegenrichtung, 74 davon außerhalb der Ordner für Erweiterungen; am 25. Dezember waren es 83 und 46 | gemessen | [geteilte-domaene/04](../../.scratch/geteilte-domaene/issues/04-domaene-ohne-vertrag.md), [architecture/167](../../.scratch/architecture/issues/167-bestandslisten-fuer-regeln-ohne-pruefung.md) |
| 5 | Abweichung | Der Zusammenbau entscheidet nichts Fachliches; Entscheidungen liegen in der Domäne | 25 von 122 Dateien unter `src/main/app/` haben zehn oder mehr Verzweigungen, vorn `catalog-session-commands.ts` (49), `serve-core.ts` (38), `aggregate-sessions.ts` (37) und `workflow-session-delivery.ts` (34). Einstiege der CLI zählen mit | gemessen, grob über Zeilenanfänge | prozesse-und-zusammenbau/16 bis 27 |
| 6 | Abweichung | Routen reichen nur weiter | `extension-flow.ts:39` und `terminal-focus.ts:81` halten Freigaben mit eigener Uhr | nachgelesen | [vertrag-und-ipc/04](../../.scratch/vertrag-und-ipc/issues/04-einmal-freigaben-aus-den-routen.md) |
| 7 | Abweichung | Nur Adapter kennen Dateinamen | Die Namen der Bestände stehen im Port `src/main/ports/app-data.ts:10` und folgende, weitere im Zusammenbau (`agent-api-host-parts.ts:74`, `host-parts.ts:194`) | nachgelesen | architecture/167 |
| 8 | Fehlt noch | Ein Server `minimap` für Agenten | Agenten-API und Interaktionsseiten sind zusammengelegt. Daneben gibt es die Arten `studio`, `extensions`, `work-contexts` und `folder` (`src/shared/mcp/server-switch.ts`) | nachgelesen | erweiterungen/82, 83; für `work-contexts` und `folder` keines gefunden |
| 9 | Fehlt noch | Kern und Nutzer nutzen dieselbe API | 147 begründete Ausnahmen auf `core`, am 23. Dezember 120. erweiterungen/38 ist durch 57 bis 93 ersetzt | gemessen | erweiterungen/57 bis 93 |
| 10 | Druckstelle | Der Rahmen importiert keinen Bereich, neue Importe sind gesperrt | 362 Importe stehen auf den Listen, am 25. Dezember 356. Die Sperre verhindert Stilles, nicht das Wachsen. Dazu 498 Importe von außen in Stores des Rahmens, die nur gemeldet werden | gemessen | oberflaechen-architektur/25 |
| 11 | Druckstelle | Viele Änderungen zugleich, nicht in denselben Dateien | `routes/all.ts` hatte seit dem 23. Dezember 54 Commits, `route-dependencies.ts` 29, `host-parts.ts` 21, `compose.ts` 16 | gemessen, ohne Merges | erweiterungen/59, lange blockiert |

## Seit der letzten Prüfung

Verglichen mit den elf Druckstellen vom 23. Dezember.

| Befund | Stand |
| --- | --- |
| 1 Fachlogik in `app/` | offen, beide genannten Dateien liegen dort (Befund 5) |
| 2 Routen entscheiden | zum Teil gelöst: `routes/workflow.ts` reicht nur weiter, `ideation.ts` ist weg; zwei Freigaben offen (Befund 6) |
| 3 `AppData` ohne sicheres Schreiben | gelöst: `json-file.ts` schreibt mit `flush` und liest eine BOM; das Register meldet einen Fehler aber nur ins Protokoll (Befund 3) |
| 4 Domäne importiert Vertrag | offen, schlechter: 58, dann 83, jetzt 114 (Befund 4) |
| 5 Vier Dateien mit Ausnahmen | offen, dieselben vier Dateien, fünf Importe |
| 6 Inbox fragt alle 1,5 s ab | offen: `autopilot-decisions.ts:313`, `autopilot-questions.ts:214`, Takt in `session-hold.ts:24` |
| 7 Freigaben auf `core` | offen, mehr: 120, jetzt 147 (Befund 9) |
| 8 `InteractionReach` ohne Umsetzung | gelöst: Die App stellt über `sessions.send` zu; der Port dient laut Kopfkommentar nur noch den Proben |
| 9 `compose.ts` und `all.ts` | zum Teil gelöst: `compose.ts` hat 63 Zeilen; `all.ts` hat 377 und bleibt der häufigste Treffpunkt (Befund 11) |
| 10 Große Stores | zum Teil gelöst: `view.ts` 163 Zeilen und 30 Glieder; `terminals.ts` 424 Zeilen und 35 Glieder |
| 11 Dateien ab 380 Zeilen | offen: 117 Dateien; der alte Bericht nennt keine vergleichbare Gesamtzahl |

## Kennzahlen

Commit `da50fc5fda`, Stufe A. Sie informieren und sperren nichts.

Der letzte Bericht hält keine Kennzahlen fest; das ist der erste Stand.

| Kennzahl | Jetzt | Vorher |
| --- | --- | --- |
| Gesamtnote von 100 (höher ist besser) | 88,5 | – |
| Funktionen über 60 Zeilen je 1000 | 18,4 | – |
| Dateien mit starker Kopplung in % | 4,6 | – |
| Dateipaare verschiedener Ordner, die sich gemeinsam ändern | 93 | – |
| Duplikate in % | 0,2 | – |
| Import-Zyklen | 0 | – |

**Komplex und oft geändert** (6 Monate):

- `src/main/ipc/routes/native.ts`: 64 Commits
- `src/main/ipc/routes/all.ts`: 336 Commits
- `src/renderer/src/stores/terminals.ts`: 124 Commits
- `src/main/pull-requests/index.ts`: 60 Commits
- `src/main/index.ts`: 66 Commits

**Ändern sich gemeinsam** (12 Monate):

- `src/main/app/compose.ts` und `src/main/ipc/routes/all.ts`: 94 Commits, 34 %
- `src/main/ipc/routes/all.ts` und `src/shared/contract/index.ts`: 51 Commits, 30 %
- `src/main/index.ts` und `src/preload/index.ts`: 36 Commits, 69 %
- `src/main/index.ts` und `src/renderer/src/stores/terminals.ts`: 26 Commits, 33 %
- `src/preload/index.ts` und `src/renderer/src/stores/terminals.ts`: 25 Commits, 35 %

<!-- kennzahlen: {"commit":"da50fc5fda0bbc34038392b6a9170961e66032ac","fallow":"3.54.0","note":88.5,"gemeinsam":93,"langeFunktionen":18.4,"starkGekoppelt":4.6,"duplikate":0.2,"zyklen":0} -->

Gemessen auf dem Branch der Kennzahlen; sein Quelltext unter `src/` ist derselbe wie auf `29965edfef`. Es ist der Startwert, darum gibt es noch keine Bewegung zu erklären.

## Was sich automatisch prüfen lässt

Die 33 Regeln ohne vollständige Prüfung, nach dem kleinsten Mittel sortiert.

| Mittel | Regeln | Ticket |
| --- | --- | --- |
| Liste der heutigen Stellen, darf nur schrumpfen | Domäne ohne Vertrag; Routen ohne Uhr; wer lauscht; wer Prozesse startet; Dateinamen des Profils | architecture/167 |
| Regeltest mit eigenem Ticket | Schreiber und Starter von Sessions; Zusammenbau nur Verdrahtung; ein Katalog für jede Tür, damit auch „Fenster ist nur ein Client“ und Gleichstand der CLI; Einstellungen nur über die Schicht, Teil von „eine Ablage“ | sessions/103, prozesse-und-zusammenbau/27, app-rahmen/132, app-rahmen/124 |
| Prüfung erst mit dem Umbau sinnvoll | Bereiche als Kern-Erweiterungen; Ansicht nur über Typ-ID; was montiert bleibt; Gespeichertes ohne Anmeldung; Definitionen je Erweiterung; Agent-Runtime; ACP; ein Server | an den Tickets der Ziele |
| Braucht einen echten Test im Ablauf | Eintrag vor dem Prozess; ein Schreiber je Session; feste Kennung nach `/clear`; ein Kern je Profil; Stufe `control` für Prompts; Rahmen der lokalen Tür | sessions/101, 105, 108; für die letzten drei erst vorhandene Tests sichten |
| Bleibt beim Review | reine Entscheidungen in der Domäne; ein Schreiber je Bestand; Sessions in JSON; Ausnahmen aus ADR 0060; acht Regionen; Ansichten sprechen sich nicht an; Schleife beim Hersteller; Terminal als Pro-Modus; lesbares Markdown | keines |

## Verbesserungsplan

| Nr. | Schritt | Hilft Treiber | Ticket | Woran man es sieht | Am Zug |
| --- | --- | --- | --- | --- | --- |
| 1 | Eigene Chats nie aus dem Register entfernen | 1 Datensicherheit | sessions/104, nicht mehr blockiert | Test mit 600 eigenen und 600 gefundenen: alle eigenen da | Umsetzung |
| 2 | Kein neuer Weg am Session-Dienst vorbei | 1 Datensicherheit | sessions/103, nicht blockiert | Ein neunter Schreiber macht den Regeltest rot | Umsetzung |
| 3 | Session-Dienst bauen, mit Prüfung des alten Prozesses vor der Freigabe | 1 Datensicherheit | sessions/105 bis 108 | Die Liste aus Schritt 2 wird leer; ein lebender Prozess verhindert die Freigabe | Umsetzung, nach 1 und 2 |
| 4 | Fünf Bestandslisten für Regeln, die niemand prüft | 3 Parallele Arbeit, 1 | architecture/167 | Der 115. Import in Gegenrichtung macht den Test rot | Nutzer: freigeben |
| 5 | Zwei Freigaben mit Uhr an eine Stelle; vertrag-und-ipc/05 prüfen und schließen | 3 Parallele Arbeit | vertrag-und-ipc/04, 05 | Keine Route liest die Uhr für eine Entscheidung | Nutzer: freigeben |

Bewusst nicht:

- `routes/all.ts` aufteilen: erweiterungen/59 löst es mit; ein eigener Umbau vorher wäre doppelte Arbeit.
- Den Takt von 1,5 s in der Inbox ersetzen: Es gibt keinen Beleg für einen Schaden.
- Dateien nach Länge zerlegen: Die Zeilenzahl allein zeigt keinen Fehler.
- Ticket für „Verläufe in SQLite“: wartet auf die Abnahme von architecture/166.

## Grenzen

- Es gab keinen zweiten Prüfer. Wer geprüft hat, hat auch den Bericht geschrieben.
- Gelaufen sind `quality:static` und sieben Regeltests mit 241 Fällen, alle grün. Nicht gelaufen sind die ganze Testsuite, E2E und die App selbst; ein Ergebnis der CI auf `29965edfef` wurde nicht gefunden.
- Alles wurde unter Linux gelesen und gemessen. Windows und macOS sind nicht geprüft.
- Zahlen zu Verzweigungen und Commits sind grobe Hinweise. Befund 2 ist aus dem Code gelesen und nicht mit einem echten Prozess nachgestellt.
