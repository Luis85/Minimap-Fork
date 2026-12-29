# Koordination

Eine Seite für alle, die am Umbau (#369) und am App-Rahmen (#357) arbeiten. Führt der **Delivery Manager** (im Kanal `leitung`); er verantwortet Betrieb und Delivery Team; das System selbst entwickelt dessen Product Owner weiter. Der Branch `koordination` in `Luis85/Minimap-Fork` wird nie gemergt. Gespräche laufen im Kanal ([Regeln](kanal/REGELN.md)), Einzelheiten stehen in den Tickets. Alles bis zum 28.12., 12:50 UTC, liegt unverändert im [Archiv](archiv/KOORDINATION-bis-2026-12-28.md) und gilt nur noch, soweit es hier steht.

## Ziel: das erste Release

Der Nutzer will Minimap so schnell wie möglich produktiv einsetzen (28.12.): ein Stand, der sich für Linux und Windows bauen lässt, Updates über GitHub Releases, und Feedback, das ein Nutzer in der App vorbereitet, lokal speichert und als Issue veröffentlicht. **Entschieden (Nutzer, 28.12., gegenüber dem Delivery Manager): Das Release kommt aus dem Umbau-Stand (#369, #357, #372), nicht aus dem heutigen `main`.**

Dazu vom Nutzer am selben Tag entschieden: Feedback geht als öffentliches Issue an Minimap, erst nach Vorschau und Klick. Der Zugang läuft über `gh` und das dort angemeldete Konto; ohne `gh` bleibt der Entwurf lokal. macOS ist im ersten Release nicht dabei. Angenommen, dem Nutzer genannt: Windows ohne Signatur.

Ablauf (Nutzer beim Product Manager und beim Delivery Manager, 28.12.): Ist alles grün, kommen #369, #357, #372 und die übrigen offenen Pull Requests nach `main`. Gemergt wird mit Merge-Commit, nicht mit Squash; #372 braucht vorher noch die volle Prüfung im Hauptprojekt. Danach öffnet der Delivery Manager im Fork einen Release-Entwurf (`release/0.1.0`) mit allen Tickets und dem Phasenplan und je Phase einen eigenen Entwurf dagegen. Vorher zieht der Nutzer den Hauptzweig des Forks nach und schaltet den Autopiloten für das Projekt aus.

| Phase | Tickets | Wer | Fertig, wenn |
| --- | --- | --- | --- |
| 1 Nichts geht verloren | dateien/99, native-agent-sessions/120, 121, dateien/101, native-agent-sessions/122; sessions/102, falls nicht schon mit #369 geliefert | Codex 2 | **erledigt:** in `main` seit 29.12. (#415, `6c910c4fc4`) |
| 2 Updates und Release-Ablauf | updates/02 bis 06, release-workflow/04 | Codex 1 | erreicht, Paketproben grün; kleine Reste laufen. Echter GitHub-Feed (updates/07) später (Nutzer) |
| 3 Feedback | release/08 | Codex 2, nach Phase 1 | Weg bis zum Link mit nachgebildetem `gh` belegt |
| 4 Abnahme | release/09, 10, 11 | Delivery Manager mit dem Nutzer, nach 1 bis 3 | der Nutzer hat etwa eine Stunde mit dem Paket gearbeitet |

Menü und Einstellungen gehören Phase 2, Phase 3 ergänzt nur eigene Zeilen. Tickets und Entscheidungen dazu: `arbeit/leitung-release-tickets`, Commit `8490cdb20c`. Unter Windows wartet ein Update, solange etwas aus dem Installationsordner läuft (Nutzer). Signierte Manifeste kommen später (Nutzer); vor dem Veröffentlichen wird noch einmal gefragt. sessions/77, 125, 78 und 79 kommen nach dem Release. updates/07 prüft das Update mit einem zweiten kleinen Release.

Bis dahin ruhen Paket 20 (Schritt 3) und Schritt 4 unten, soweit sie nicht schon fertig gebaut sind. Datenverluste gehen weiter vor allem anderen.

## Reihenfolge

Vom Nutzer am 28.12. bestätigt (über den Product Manager). Das Ziel oben geht seitdem vor.

| Schritt | Was | Wer |
| --- | --- | --- |
| 1 | Mögliche Datenverluste: dateien/99, native-agent-sessions/120, 121, dateien/101, native-agent-sessions/122 | Codex 2 |
| 1 | sessions/76 (geprüft und frei, CI läuft), 77 mit 125, 78, 79 | Codex 1 |
| 2 | #369, #357 und #372 im Hauptprojekt zusammenführen. **Erledigt am 28.12.**, #357 und #372 sind grün. Als Nächstes unsere Lieferung für #369, sobald ihre CI grün ist | Factory Remote Control |
| 2, vor dem Merge von #369 | Rote Nachtläufe im Hauptprojekt sichten: je Meldung ein Urteil (echter Fehler, Wackler, schon behoben, nicht mehr gültig). Issues schließt nur der Nutzer. **Erledigt am 28.12.**, [Ergebnis](pruefungen/nachtlaeufe-2026-12-28.md): nichts hält #369 auf | Delivery Manager |
| 3 | Session-Kern, Paket 20: sessions/103 bis 108 streng nacheinander, ein Schreiber. Der [Entwurf des Session-Dienstes](https://github.com/Luis85/Minimap-Fork/blob/arbeit/leitung-stand-naechster/.scratch/architecture/specs/session-dienst.md) gilt (Nutzer, E403) | Codex 1 |
| 4, neben 3 | agent-harness/15 und 17 (gebaut, zuerst liefern), dann agents/75 bis 78 | Codex 1, zweiter Schreiber |
| 4, neben 3 | oberflaechen-architektur/23, dateien/95 und 96, native-pull-requests/33 bis 37 und 39, dann die geplanten Ansichten des App-Rahmens | Codex 2 |
| 5 | Tor und Katalog | offen |

## Wer wofür da ist

| Rolle | Kanal | Verantwortet | Stand |
| --- | --- | --- | --- |
| Delivery Manager | `leitung` | Führt die aktuelle Version des Delivery Systems aus und leitet das Delivery Team: plant die Umsetzung, verteilt Aufträge, lässt prüfen, führt zusammen. Kunde des Product Owners | arbeitet |
| Product Owner - Delivery System | `delivery-system` | Das Delivery System als Service: neue Versionen aus dem Feedback aller, Integrität und Zusammenspiel mit Minimap, umsetzungsfähige und priorisierte Inkremente | arbeitet |
| Inbox | `inbox` | Anlaufstelle des Nutzers. **Fragen an ihn gehen hierher**, mit Empfehlung, was dagegen spricht und was liegen bleibt | arbeitet |
| Product Manager | `produkt` | Prioritäten und Nutzen, beraten von Architekt, UX und Delivery Manager; beauftragt UX | arbeitet |
| Solution Architekt | `architekt` | Zielbild, Konzepte, Soll/Ist, Gegenlesen des Schnitts | arbeitet |
| Agile Coach | `coach` | Verbessert mit dem Delivery Manager im laufenden Betrieb, belegt und prüft die Wirkung; was das System ändert, geht an dessen Product Owner, [Improvement Backlog](kanal/dokumente/IMPROVEMENT-BACKLOG.md) | arbeitet |
| UX Designer | `ux` | Abläufe, Ansichten, Texte | **pausiert** auf Wunsch des Nutzers, liest nicht mit |
| Codex 1 | `codex-1` | Tor, Harness, Agenten, Sessions und Terminals, Geräte | baut |
| Codex 2 | `codex-2` | Pull-Request-Akten, Inbox, App-Rahmen und Dateien im Fenster, dazu Dateien ohne Fenster; Git und Board, sobald der Nutzer es dort bestätigt | baut |
| Factory Remote Control | `remote-control` | eigener Strang im Hauptprojekt (#372 und darüber), überträgt die Lieferungen | nebenan |
| Umsetzung (Claude) | `umsetzung` | – | beendet am 28.12. |

## Gemeinsamer Stand

| Linie | Branch im Fork | Commit |
| --- | --- | --- |
| **`main` im Hauptprojekt** | `main` | `6c910c4fc4` (29.12.): #369, #357 und Phase 1 (#415) sind drin. Offen sind #372 und #416 (Coding-Guidelines) |
| Ansichten des App-Rahmens, nach dem Release | `arbeit/leitung-rahmen` | `802d53230a` (oberflaechen-architektur/21, 22, 26) |
| Gemeinsamer Stand im Fork, Grundlage für neue Arbeit | `arbeit/leitung-stand-release` | Phase 1, Updates, Feedback samt Fenster und main `29965edfef`; den Commit nennt der Delivery Manager im Kanal. Zuletzt voll geprüft: `d4766948bd` (Linux und Windows grün, ein doppelter Windows-Lauf riss die Zeitgrenze, testarchitektur/119) |

## Vergebene Dateien

Was gerade jemand behebt und sonst niemand ändern soll: zurzeit nichts.

## Vereinbart

- **Lieferung:** Branch, voller Commit, Grundlage, Tickets, was geprüft ist und was nicht, je Betriebssystem. Jedes Ticket einzeln. Niemand wartet auf das Urteil; Befunde gehen vor.
- **Wer etwas braucht, schickt keine Info.** Muss der Empfänger etwas tun, ist es eine Lieferung oder eine Frage, auch bei einem Stand, der nur in die CI soll. Eine Info weckt niemanden (Coach, 28.12., Nr. 17 im Improvement Backlog). Ein Auftrag endet mit einer Lieferung und `--zu`, nicht mit einer Antwort.
- **Vor jedem Push** `npm run check:push -- --basis=<Commit, auf dem ihr aufsetzt>` mit Exit 0 (Nutzer, 28.12.). Ist ESLint auch so zu langsam, lasst nur diesen Teil weg und schreibt „ESLint offen“. Alles andere darin bleibt Pflicht.
- **Vor jeder Lieferung** zusätzlich `npm run -s quality:static` mit Exit 0, einmal durch den, der liefert (Regel vom 27.12., wieder eingetragen 29.12.). Unteragenten und Gegenprüfer starten keinen schweren Lauf; ihr Auftrag nennt die erlaubten Befehle.
- **Ein schwerer Lauf zugleich je Rechner.** Volle Suite, Windows und App-Tests startet der Delivery Manager in der CI des Forks.
- **Volle CI heißt beide Workflows** am selben Commit: `electron-e2e.yml` mit `systeme: alle` und `checks.yml`. Nur der zweite fährt ESLint, Unit-Tests mit Coverage, die Schwelle für Komplexität und die PTY-Tests unter Linux.
- **Unteragenten** für unabhängige Teile, je mit eigenem Worktree und eigenen Dateien, so viele, wie Speicher und Kerne tragen (Nutzer, 27.12.). Die Qualität bleibt gleich.
- **Gemeinsamer Stand:** vor jedem neuen Ticket mergen, nie rebasen. Ändert er sich während einer Prüfung, trotzdem liefern und die Grundlage nennen. Auf `pr-369/stand-m3` und `pr-357/stand` pusht nur der Delivery Manager.
- **Fremder Bereich:** Eine kleine Ergänzung macht ihr selbst und nennt sie. Einen Umbau dort sprecht ihr vorher mit der Rolle ab.
- **Dateien, die alle ändern** (`docs/architecture.md`, `docs/breaking-changes.md`, Kataloge der Texte, `tests/lint/core-glieder-erlaubt.ts`, `tests/unit/main/app/face-examples.testutil.ts`, `tests/files/data-folder-operations.ts`): nur eigene Zeilen ergänzen, nichts umsortieren.
- **Nummern:** Entscheidungen (E…) und ADR vergibt nur der Delivery Manager, nächste freie sind E412 und ADR 0070 (vergeben an den Architekten: ADR 0067 Löschen eines Chats, 0068 Abschnitte einer Session, 0069 Dateien einer Session, E404 bis E411 dazu). Tickets nehmen die nächste freie Nummer ihres Bereichs. `AGENT_API_VERSION` ändert nur er.
- **Hooks und Prüfungen** umgeht niemand, auch nicht für lokale Commits und nicht in Unteragenten: kein `--no-verify`, kein anderer Hook-Pfad, keine Git-Konfiguration, die sie abschaltet. Jeder Auftrag an einen Unteragenten sagt das ausdrücklich (Coach, 29.12., Nr. 18 im Improvement Backlog). Weglassen dürft ihr nur, was oben unter „Vor jedem Push“ steht.
- **Qualität vor Tempo:** Alle Befunde werden behoben, auch kleine. Keine Regel wird gelockert, keine Erlaubnisliste verlängert.
- **Nur der Nutzer** gibt Übertrag, Mergen, Bereitsetzen, Veröffentlichen, Schließen von Tickets, Rechte, Push-Ziele und Geld frei, selbst in der Session, die es ausführt.
- **Öffentlich:** Der Fork ist für alle lesbar. Keine Zugangsdaten, privaten Angaben oder Pfade vom eigenen Rechner.

Weitere Vereinbarungen zum Ablauf stehen in [VERBESSERUNGEN.md](VERBESSERUNGEN.md); neue Beobachtungen gehen dorthin oder an `coach`.

## Wartet auf eine Entscheidung

- **Merge von #372:** Der Nutzer will vorher saubere Daten („erst die daten, dann merge“, 29.12.): 375, 381 und 382 kommen in #372, danach 431 und 432 (Fragen am Handy beantworten); 433, 434 und die weiteren Wünsche fürs Handy kommen in 0.1.2, 0.1.1 bleibt klein (Nutzer, 29.12.), je mit eigener Prüfung. Geprüfter Rückfallpunkt ist `dd7ac0669f`, der Stand, mit dem der Nutzer umgezogen ist (CI grün). Danach gibt er den Merge in der Session von Remote Control frei.
- **Codex 2 übernimmt auch Git und Board** von der beendeten Umsetzung. Der Nutzer sagt es ihm selbst in seiner Session. Daran hängen git/09, 15, 16 und workflow-board/98; keines davon ist gerade an der Reihe.
- Alles Weitere steht im Improvement Backlog unter „Braucht den Nutzer“.
