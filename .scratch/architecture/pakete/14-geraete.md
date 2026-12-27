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

- 49 · 3beb59cf84 · Gerätezugang, Rechte, Ziele und Begrenzung am Tor. Gegenprüfung ohne offene Befunde. Die Geräteansichten und der Anschluss der Handyseite folgen in 60, 53 und 61. E329 beantwortet die Profilfrage. Linux, kein Windows oder macOS.

- 60 · b476d58f56 · Bildschirmstrom und Eingaben der Handyseite am Tor. Gegenprüfung führte zu erneuter Prüfung von Ort und Status vor dem Schreiben sowie geordneten Bildschirmabfragen. Fenstervertrag unverändert. Linux, kein Windows oder macOS.

- 53 · 77c0c6310a · Lesende Geräteansichten von Sessions und offenen Projekten. Git/14 verwendet die registrierten Namen `pull-requests.list` und `pull-requests.inspect`. Nach Gegenprüfung wird das Ordnerziel auch bei laufendem Strom neu geprüft. Linux, kein Windows oder macOS.

- 61 · 3cbb1ff9bf · Aufträge, Antworten, Starts und Terminaleingaben am Tor. E329, gemeinsame Reservierung und Entzug auch nach dem Vormerken. Nach Gegenprüfung Tokenzugang verpflichtend, Prüfung des Arbeitsordners vor der Übergabe und vor der Bestätigung. Linux, kein Windows oder macOS.

- 62 · 9679897538 · Geräteprotokoll und letzte Aktivität im Fenster. Zurückgewiesene Schreibversuche und Verfall werden erfasst. Nach Gegenprüfung werden Gerätebezug und Session vor einer Vormerkung gesichert, nach Dateifehlern erneut geprüft und neuere Generationen erhalten. Linux, kein Windows oder macOS.
