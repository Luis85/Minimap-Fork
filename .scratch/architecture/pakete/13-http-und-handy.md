# Paket 13: HTTP und Handy

**Branch:** `paket/13-http-und-handy` im Repository `Luis85/Minimap-Fork`, **Basis:** `pr-369/stand-m3`

## Ziel

Der Katalog ist über HTTP auf dem eigenen Rechner erreichbar, und Remote Control vom Handy liest und schreibt durch dasselbe Tor.

## Voraussetzungen

Diese Pakete müssen in `pr-369/stand-m3` gemergt sein: 05 Einstellungen, 06 Session-Kern, 07 Harness und Agenten, 08 Dateien und Git, 12 Sessions im Katalog. Tickets, deren Blocker schon erfüllt sind, gehen auch vorher.

## Umfang

11 Tickets. Jedes Ticket beschreibt, was zu bauen ist, und seine Kriterien. Die Reihenfolge ergibt sich aus „Blocked by“ in den Tickets.

| Ticket | Titel | Braucht zuerst |
| --- | --- | --- |
| [agenten-zugriff/49](../../agenten-zugriff/issues/49-art-device-am-tor-fuer-ein-gekoppeltes-geraet.md) | Art `device` am Tor für ein gekoppeltes Gerät | 59, Paket 12 |
| [agenten-zugriff/52](../../agenten-zugriff/issues/52-http-gesicht-als-reine-funktion.md) | HTTP-Gesicht als reine Funktion | nichts |
| [agenten-zugriff/53](../../agenten-zugriff/issues/53-remote-control-liest-durch-das-tor.md) | Remote Control liest durch das Tor | 49, 60, Paket 06, Paket 07, Paket 08 |
| [agenten-zugriff/55](../../agenten-zugriff/issues/55-loopback-listener-mit-zwei-pfadfamilien-und-eigenem-schalter.md) | Loopback-Listener mit zwei Pfadfamilien und eigenem Schalter | 52, Paket 05 |
| [agenten-zugriff/56](../../agenten-zugriff/issues/56-stroeme-ueber-http-als-zeilenweises-json.md) | Ströme über HTTP als zeilenweises JSON | 55 |
| [agenten-zugriff/57](../../agenten-zugriff/issues/57-durchstich-und-rezept-curl-gegen-minimap-serve-http.md) | Durchstich und Rezept: `curl` gegen `minimap serve --http` | 56 |
| [agenten-zugriff/59](../../agenten-zugriff/issues/59-geraetetokens-als-teil-des-kerns-mit-bestand-im-profil.md) | Gerätetokens als Teil des Kerns, mit Bestand im Profil | Paket 05 |
| [agenten-zugriff/60](../../agenten-zugriff/issues/60-remote-screen-und-remote-input-terminal-nur-fuer-geraete.md) | `remote.screen` und `remote.input`: Terminal nur für Geräte | 49, Paket 06 |
| [agenten-zugriff/61](../../agenten-zugriff/issues/61-remote-control-schreibt-durch-das-tor.md) | Remote Control schreibt durch das Tor | 53, 60, Paket 06, Paket 07, Paket 12 |
| [agenten-zugriff/62](../../agenten-zugriff/issues/62-protokoll-der-handlungen-eines-geraets.md) | Protokoll der Handlungen eines Geräts | 49, 60, 61 |
| [agenten-zugriff/63](../../agenten-zugriff/issues/63-zertifikat-von-remote-control-ein-fremder-wechsel-faellt-auf.md) | Zertifikat von Remote Control: Ein fremder Wechsel fällt auf | 59 |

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
- Der aktuelle `pr-369/stand-m3` ist hineingemergt, `npm run check:push` ist grün und alles ist auf `paket/13-http-und-handy` gepusht. In `pr-369/stand-m3` übernommen wird das Paket erst danach und nicht von dir.
- Unter „Ergebnis“ steht kurz: was gebaut ist, was offen ist, welche Fragen der Nutzer entscheiden muss, was nicht geprüft ist.

## Ergebnis

Teillieferung, Stand 26. Dezember 2026: die zwei Tickets im Vorrang, die ohne Paket 12 gehen (Nutzer, 26.12.).

**Gebaut, unabhängig geprüft, Befunde behoben, je ein Kriterium offen:** agenten-zugriff/59 (Gerätetokens im Kern, Kriterium 8) und 63 (Zertifikat, Kriterium 6). Offen ist nur, wer die Dateien lesen darf: Unter Linux ist es geprüft, die Tests für Windows und macOS sind geschrieben, liefen aber nie. Dafür braucht es die Plattform-Jobs.

**Folge für Nutzer:** Jedes Gerät koppelt nach dem Umzug einmal neu (E187).

**Frage, mit Empfehlung im Ticket 59:** Einschalten und „Weiteres Gerät koppeln“ gehen noch über den Kanal des Fensters statt durch das Tor. Empfehlung: mit 49 oder 53.

**Nicht geprüft:** E2E (Journey 18 ist angepasst, lief aber nicht), der Verbindungstest `--test-remote-control`, ein echtes Handy, die laufende App, Windows, macOS, `npm run check` als Ganzes.
