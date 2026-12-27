# Paket 14: Geräte am Tor

**Branch:** `paket/14-geraete` im Repository `Luis85/Minimap-Fork`, **Basis:** `pr-369/stand-m3` samt `paket/13-http-und-handy`

## Ziel

Ein gekoppeltes Handy liest und schreibt über dieselben Operationen wie alle anderen, durch dasselbe Tor. Darauf baut der Server für Remote Control auf (#384, remote-control/85 bis 94).

## Voraussetzungen

Die Tickets sind aus Paket 13 herausgelöst. Der Branch enthält schon, was sie brauchen: Session-Kern, Harness, Sessions im Katalog, Gerätetokens (59) und Zertifikat (63). Die Nachprüfung nach E230 ist bestanden, und der Nutzer hat die Tickets vorgezogen; der Satz „Gebaut wird erst, wenn der Nutzer das Gate freigibt“ ist damit erfüllt.

- **git/14** (Pull Requests lesen) fehlt noch und kommt mit Paket 08. 53 braucht es für die Pull Requests; der Rest von 53 geht vorher.
- **Entfernen eines Geräts:** Zwei kleine Behebungen in `paired-devices.ts`, `shares.ts` und `private-file.ts` macht die Umsetzung auf `paket/13-http-und-handy`. Diese Stellen bitte nicht gleichzeitig ändern.

## Umfang

Fünf Tickets in dieser Reihenfolge. Je fertigem Ticket pushen und den Commit in `KOORDINATION.md` nennen, damit die Prüfung nebenher läuft.

| Ticket | Titel | Braucht zuerst |
| --- | --- | --- |
| [agenten-zugriff/49](../../agenten-zugriff/issues/49-art-device-am-tor-fuer-ein-gekoppeltes-geraet.md) | Art `device` am Tor für ein gekoppeltes Gerät | 59, Paket 12 |
| [agenten-zugriff/60](../../agenten-zugriff/issues/60-remote-screen-und-remote-input-terminal-nur-fuer-geraete.md) | `remote.screen` und `remote.input`: Terminal nur für Geräte | 49, Paket 06 |
| [agenten-zugriff/53](../../agenten-zugriff/issues/53-remote-control-liest-durch-das-tor.md) | Remote Control liest durch das Tor | 49, 60, Paket 06, Paket 07, Paket 08 |
| [agenten-zugriff/61](../../agenten-zugriff/issues/61-remote-control-schreibt-durch-das-tor.md) | Remote Control schreibt durch das Tor | 53, 60, Paket 06, Paket 07, Paket 12 |
| [agenten-zugriff/62](../../agenten-zugriff/issues/62-protokoll-der-handlungen-eines-geraets.md) | Protokoll der Handlungen eines Geräts | 49, 60, 61 |

## Worauf es ankommt

- Für Geräte ist das Tor eine Sicherheitsgrenze (E167). Jede Operation der Liste braucht einen Test ohne ihr Recht, jede andere einen Test, dass sie abgewiesen wird.
- Kein Pfad und kein Inhalt aus Minimaps Datenordner geht an ein Gerät (E219, E267, E278).
- „Kein Halter“ heißt nicht „Fenster“: Wo nur der Besitzer gemeint ist, `isOwner(caller)` prüfen. Daran sind 07 und 12 zuerst gescheitert.
- **Offene Frage an den Nutzer, nötig erst für 61:** mit welchem Berechtigungsprofil Aufträge und Starts vom Gerät laufen (E327). Bis zur Antwort das heutige Verhalten nicht ändern.

## Auftrag

Setze das ganze Paket um. Wie du vorgehst, womit du arbeitest und in welchen Schritten, entscheidest du. Der Skill `factory` wird dafür nicht verwendet.

1. Hole `pr-369/stand-m3` und merge ihn in diesen Branch.
2. Lies `AGENTS.md`, `docs/architecture.md`, den Plan ([Zielarchitektur](../../architecture/specs/zielarchitektur.md)) und die Tickets. Für Codex gilt zusätzlich `docs/agents/codex.md`.
3. Baue die Tickets mit Tests und Dokumentation.
4. Lass das Ergebnis unabhängig gegenprüfen, etwa in einem frischen Kontext, und behebe, was dabei auffällt, auch Kleineres.
5. Hake belegte Kriterien ab und stelle fertige Tickets in die Prüfspalte (siehe `docs/agents/issue-tracker.md`).

## Grenzen

- Gearbeitet wird nur im Fork `Luis85/Minimap-Fork` und nur auf diesem Branch. Den Übertrag ins Hauptprojekt macht eine andere Sitzung.
- Keinen Pull Request öffnen, bereit setzen oder mergen, nichts nach `main` pushen, kein Ticket schließen, keine Geschichte umschreiben. Verlangt eine Projektregel oder ein Skill einen Pull Request, gilt diese Datei.
- Keine Regel lockern, keine Erlaubnisliste verlängern und keinen Test abschalten, um grün zu werden.
- Eine Entscheidung, die Plan und Ticket nicht tragen, triffst du nicht. Schreibe die Frage mit deiner Empfehlung ins Ticket, lass es offen und arbeite am Rest weiter.
- Alle Operationen des Katalogs laufen über denselben Weg. Bräuchte eine Operation eigenen Code nur für CLI oder MCP, halte bei diesem Ticket an und frage.

## Fertig

- Jedes Ticket steht mit belegten Kriterien in der Prüfspalte oder ist mit einer genannten Frage offen.
- `npm run check`, `npm run quality:change -- --base origin/pr-369/stand-m3` (oder wie dein Remote für den Fork heißt) und die betroffenen E2E-Tests (`node tests/e2e/run.mjs --affected`) sind grün. Was du nicht prüfen konntest, etwa ein anderes System, steht dabei.
- Der aktuelle `pr-369/stand-m3` ist hineingemergt, `npm run check:push` ist grün und alles ist auf `paket/14-geraete` gepusht. In `pr-369/stand-m3` übernommen wird das Paket erst danach und nicht von dir.
- Unter „Ergebnis“ steht kurz: was gebaut ist, was offen ist, welche Fragen der Nutzer entscheiden muss, was nicht geprüft ist.

## Ergebnis

Alle fünf Tickets stehen nach unabhängiger Gegenprüfung in der Prüfspalte. Die Profilfrage ist mit E329 entschieden. Es gibt keine offene Entscheidung für den Nutzer.

- 49 · `552259ed8d` · Gerätezugang, Rechte, Ziele und Begrenzung am Tor.
- 60 · `3f42bcea34`, Nacharbeit `59656d6696` · Bildschirmstrom und Eingaben der Handyseite. Ort, Terminal, sichtbarer Auftrag und Status werden unmittelbar vor dem Schreiben geprüft. Zwei Läufe ohne beobachtbare Pause im selben CLI-Terminal sind nicht immer unterscheidbar (ADR 0054).
- 53 · `066f484536`, Nacharbeit mit 61 · Lesezugriff auf offene Projekte. Die Geräteansicht entsteht aus den tatsächlich beigesteuerten Operationen. Mehrere Leser teilen sich den Abruf, der letzte Entzug bricht ihn ab. Ein vorgemerkter Abruf darf nach HTTP 202 weiterlaufen.
- 61 · `71790df41b` · Aufträge, Antworten, Starts und Terminaleingaben mit gemeinsamer Reservierung, erneuter Rechteprüfung und Entzug auch nach dem Vormerken. Beim Zusammenführen mit 13 werden abgelaufene Kopplungen auch nach Ausfall beider Dateien nachgetragen. Maßgeblich ist die letzte Auswahl des Besitzers. Von alten Daten ist nur die letzte Ausführung bekannt.
- 62 · `d1b43a1c1e` · Geräteprotokoll und letzte Aktivität im Fenster. Zurückgewiesene Schreibversuche und Verfall werden erfasst. Nach Schreibfehlern wird die letzte Aktivität erneut versucht. Fehlende Aktionszeilen werden gemeldet und nicht nachgeschrieben. Unbekannte Dateifassungen bleiben erhalten.

### Prüfstand unter Linux

- 62 · 644 gezielte Tests, ein Windows-Fall übersprungen. 2.960 betroffene App-Tests und 1.434 Regeltests grün. Beide Handyabläufe im Electron-Test mit Beispieldaten nach der Zusammenführung grün.
- Auf einem Zwischenstand lief `npm run check` bis zu den Tests (47.708 grün, 87 übersprungen, 11 rot). Die Regel am Fernsteuerungsport ist korrigiert. Nachlauf aller betroffenen Testdateien mit einem Worker und umask 0022 für den Kopiertest: 168 grün, fünf Überschreitungen in `backlog-file.limits.test.ts`. Einzeln ohne andere Prüfungen 55 grün, zwei über 500 ms (590 und 596 ms). Die Zeitgrenze blieb unverändert. Kein grüner Gesamtlauf.
- `--affected` auf dem Zwischenstand: 316 von 320 bestanden. Die vier Fälle zu Raster, Azure, Studio und Terminalende liefen einzeln grün. Für beendete Kindprozesse wurde ein Subreaper verwendet. Windows und macOS wurden hier nicht geprüft.

### Nacharbeit zu 61 und 62

- 61 · `849c7a4e6f` · Die Handyseite fragt mit derselben Auftragskennung und ursprünglichen Fassung nach. Der HTTPS-Test trennt die Verbindung nach der Reservierung. Eine Wiederholung ergibt genau eine Übergabe. Die Quittungen bleiben je Profil und Gerät auch beim Aus- und Einschalten erhalten. Nach einer Unterbrechung fragt die Seite selbst nach. Die Nachfrage kann keinen neuen Auftrag auslösen. Fehlt die Kennung, lehnt der Server die Eingabe ab. Der Server hält bis zu 512 Einträge im Speicher und verdrängt nur abgeschlossene Aufträge. Ein Neuladen der Seite verwirft den Entwurf und seine Kennung.
- E329 · Bei Übergabe zählt die aktuelle Wahl am Rechner. Der Lesemodus fremder Agenten bleibt bestehen. Laufende Starts bleiben auch nach hundert weiteren Ergebnissen bekannt. Ein gesperrtes Projekt verhindert die Anzeige der anderen nicht. Die Ergebnisse der Slash-Proben stehen im Ticket 61.
- E336 · `4ab23de538` · Beim Ausschalten verfallen die Vormerkungen beider Testgeräte auch nach sofortigem Wiedereinschalten. Der aktive Lauf endet regulär. Das Protokoll enthält den Verfall bereits vor Laufende und danach weiterhin genau einmal.
- 62 · `175c288252`, `6a664f7758` · Die Sessionkennung bleibt über das Ausschalten hinaus gültig. Startnachfragen erzeugen keine weiteren Zeilen. Bei Widerruf zählt das Ergebnis der Übergabe. Gleiche Ablehnungen werden pro Gerät, Operation und Ergebnis während einer Minute gezählt. Nach einem Neustart in derselben Minute bleibt die bereits geschriebene Zeile unverändert.
- E337 bis E339 · Von den vollständigen, bekannten Dateien bleiben die neuesten zwanzig zu je höchstens 1 MiB. Fremde und beschädigte Dateien können zusätzlichen Platz belegen. Das Fenster zeigt die letzten zwanzig Handlungen je Gerät und warnt bei Schreibausfall. Die Bedienung bleibt möglich.
