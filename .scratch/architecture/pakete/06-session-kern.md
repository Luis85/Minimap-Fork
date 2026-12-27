# Paket 06: Session-Kern

**Branch:** `paket/06-session-kern` im Repository `Luis85/Minimap-Fork`, **Basis:** `pr-369/stand-m3`

## Ziel

Der Kern kennt alle Sessions in einem Register. Je Session schreibt genau einer, Sessions starten und enden über den Katalog, und der Autopilot läuft auch ohne Fenster.

## Voraussetzungen

Erfüllt: Paket 01 ist in `pr-369/stand-m3` übernommen und hier schon enthalten.

## Umfang

13 Tickets. Jedes Ticket beschreibt, was zu bauen ist, und seine Kriterien. Die Reihenfolge ergibt sich aus „Blocked by“ in den Tickets.

| Ticket | Titel | Braucht zuerst |
| --- | --- | --- |
| [sessions/68](../../sessions/issues/68-session-eintrag-und-register-im-kern.md) | Session-Eintrag und Register im Kern | nichts |
| [sessions/69](../../sessions/issues/69-terminals-und-native-sessions-melden-an-das-register.md) | Terminals und native Sessions melden an das Register | 68 |
| [sessions/70](../../sessions/issues/70-sessions-aus-den-listen-der-anbieter-und-die-nebenablagen-al.md) | Sessions aus den Listen der Anbieter und die Nebenablagen als Felder | 69 |
| [sessions/71](../../sessions/issues/71-ein-schreiber-je-session-mit-zaun.md) | Ein Schreiber je Session mit Zaun | 69 |
| [sessions/72](../../sessions/issues/72-sessions-list-get-watch-und-read-im-katalog.md) | `sessions.list`, `get`, `watch` und `read` im Katalog | 69 |
| [sessions/73](../../sessions/issues/73-sessions-start-end-und-rename-im-katalog.md) | `sessions.start`, `end` und `rename` im Katalog | 72, 71 |
| [sessions/74](../../sessions/issues/74-abgleich-der-sessions-nach-einem-absturz-des-kerns.md) | Abgleich der Sessions nach einem Absturz des Kerns | 71 |
| [sessions/76](../../sessions/issues/76-sessions-start-startet-eine-direkte-terminal-session-aus-dem.md) | `sessions.start` startet eine direkte Terminal-Session aus dem Fenster; ohne Fenster `no-window` | 73 |
| [sessions/77](../../sessions/issues/77-der-kern-haelt-die-pty-einer-direkten-terminal-session.md) | Der Kern hält die PTY einer direkten Terminal-Session | 69, 71, 74 |
| [sessions/78](../../sessions/issues/78-das-fenster-zeigt-eine-vom-kern-gehaltene-terminal-session-u.md) | Das Fenster zeigt eine vom Kern gehaltene Terminal-Session und hängt sich an | 77 |
| [sessions/79](../../sessions/issues/79-sessions-start-startet-eine-direkte-terminal-session-ohne-fe.md) | `sessions.start` startet eine direkte Terminal-Session ohne Fenster | 76, 77 |
| [always-on-agents/30](../../always-on-agents/issues/30-der-autopilot-laeuft-im-kern-minimap-autopilot-startet-ihn-o.md) | Der Autopilot läuft im Kern; `minimap autopilot` startet ihn oder verbindet sich | sessions/73, sessions/74, Paket 01 |
| [agenten-zugriff/64](../../agenten-zugriff/issues/64-hinweis-wenn-der-kern-das-abmelden-am-mac-aufhaelt.md) | Hinweis, wenn der Kern das Abmelden am Mac aufhält: Kriterium 2 | sessions/68, sessions/69 |

Zu agenten-zugriff/64: Der größte Teil ist gebaut. Es fehlt der laufend aktuelle, sofort lesbare Arbeitsstand, damit macOS das Abmelden nicht abbricht, wenn nichts arbeitet (E309). Ist der Stand unklar, fragt Minimap.

## Koordination

Fragen, Teillieferungen und den Abschluss meldest du in `KOORDINATION.md` auf dem Branch `koordination`, Abschnitt „Codex“ oder „Umsetzung“. Lies vorher die Regeln dort und `VERBESSERUNGEN.md`. Die Umsetzung baut zugleich Paket 03; beide berühren das Tor (`src/main/agent-api/`), also dort klein ändern und früh teilliefern.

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
- Der aktuelle `pr-369/stand-m3` ist hineingemergt, `npm run check:push` ist grün und alles ist auf `paket/06-session-kern` gepusht. In `pr-369/stand-m3` übernommen wird das Paket erst danach und nicht von dir.
- Unter „Ergebnis“ steht kurz: was gebaut ist, was offen ist, welche Fragen der Nutzer entscheiden muss, was nicht geprüft ist.

## Ergebnis

Teillieferung `9c005e436b` mit Register, Backend-Meldungen, Profilumzug, Schreibzaun und Arbeitsstand am Mac. Gemeinsamer Stand `0f77383653` eingemergt. `72042833e9` verwirft verspätete Meldungen nach einem Kennungs- oder PTY-Wechsel.

Die Leseoperationen (72) sind im Katalog. Zu den acht Befunden auf 9c005e436b wurden Neustart und Abgleich, unbekannter Status, Anhängen externer Sessions, Sicherung defekter Dateien, nachträgliche Übernahme fehlender Bindungen, gemeinsame Profilsperre, frische Abmeldeprüfung und Regelverstöße bearbeitet. Ein gespeicherter freier nativer Verlauf oder ein bestätigtes Terminalende löst die Sperre. Ein unterbrochener Lauf ohne Nachweis bleibt unklar.

Die Warteschlange prüft die Schreibberechtigung vor der Zustellung. Bei synchroner Bestätigung des Abbruchs kommt der Besitzer vor dem nächsten Agenten zum Zug (71). Das Register begrenzt ungeschützte beendete Einträge (68). Der Umzug erfasst auch geänderte Anbieterkennungen (70). Ein abgelöster Prozess blieb beim erneuten Öffnen des Profils unter Linux bis zur Endmeldung gesperrt (74).

Start, Umbenennen und Ende sind im Katalog (73). Unter Linux startete ein Client über `minimap serve --folder` einen nativen Chat mit Ersatzanbieter, las ihn aus der Liste und beendete ihn ohne Fenster.

Offen bleiben der Gerätezugriff (agenten-zugriff/49), die Live-Prüfung zu 74, direkte PTYs und Autopilot. Gesamtprüfung, vollständige E2E, Windows und macOS stehen aus.
