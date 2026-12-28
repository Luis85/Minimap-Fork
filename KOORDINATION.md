# Koordination

Eine Seite für alle, die am Umbau (#369) und am App-Rahmen (#357) arbeiten. Führt der **Delivery Manager** (im Kanal `leitung`); er verantwortet Betrieb und Delivery Team; das System selbst entwickelt dessen Product Owner weiter. Der Branch `koordination` in `Luis85/Minimap-Fork` wird nie gemergt. Gespräche laufen im Kanal ([Regeln](kanal/REGELN.md)), Einzelheiten stehen in den Tickets. Alles bis zum 28.12., 12:50 UTC, liegt unverändert im [Archiv](archiv/KOORDINATION-bis-2026-12-28.md) und gilt nur noch, soweit es hier steht.

## Ziel: das erste Release

Der Nutzer will Minimap so schnell wie möglich produktiv einsetzen (28.12.): ein Stand, der sich für Linux und Windows bauen lässt, Updates über GitHub Releases, und Feedback, das ein Nutzer in der App vorbereitet, lokal speichert und als Issue veröffentlicht. **Entschieden (Nutzer, 28.12., gegenüber dem Delivery Manager): Das Release kommt aus dem Umbau-Stand (#369, #357, #372), nicht aus dem heutigen `main`.**

Dazu vom Nutzer am selben Tag entschieden: Feedback geht als öffentliches Issue an Minimap, erst nach Vorschau und Klick. Der Zugang läuft über `gh` und das dort angemeldete Konto; ohne `gh` bleibt der Entwurf lokal. macOS ist im ersten Release nicht dabei. Angenommen, dem Nutzer genannt: Windows ohne Signatur.

| Schritt | Was | Wer | Wartet auf |
| --- | --- | --- | --- |
| 1 | Datenverluste: dateien/99, native-agent-sessions/120, 121, 122, dateien/101 | Codex 2 | – |
| 1 | Nächste Lieferung für #369 mit sessions/102, danach App-Rahmen nachführen. sessions/76 bis 79 nur, wenn rechtzeitig frei | Delivery Manager, überträgt Factory Remote Control | CI; Ja des Nutzers zum Übertrag |
| 1 | Acht gebaute Handy-Pakete, „Proben“ entfernen, dann einen festen Commit nennen | Factory Remote Control | – |
| 2 | Pakete aus diesem Stand für Windows und Linux bauen, installieren, starten; Umzug eines alten Profils an einer Kopie; Rückweg als Text | Delivery Manager | 1 |
| 2 | #369, #357 und #372 nach `main`. Der Workflow „Pakete“ baut ein Release nur aus einem Commit in `main` | der Nutzer, Vorlage vom Product Manager | Abnahme |
| 3, daneben | Updates und Release-Entwurf: updates/02, 03, 04, 06, release-workflow/04 | Codex 1 | fester Commit; vorher auf dem gemeinsamen Stand beginnen, sobald sessions/77 mit 125 und 78 geliefert ist. sessions/79 nur sichern |
| 3, daneben | Feedback-Formular (release/08, auf `arbeit/leitung-stand-naechster`) und Update-Eintrag im Kopf (updates/05) | Codex 2, nach den Datenverlusten | updates/03 für den Eintrag |
| 4 | Erstes Release nach einer Stunde normaler Arbeit des Nutzers mit dem Paket, danach ein kleines zweites als Beleg für das Update (updates/07) | der Nutzer veröffentlicht | 2 und 3 |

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
| Umbau (#369), Grundlage für neue Arbeit | `pr-369/stand-m3` | `b1abf98761` |
| Nächster gemeinsamer Stand | `arbeit/leitung-stand-naechster` | `ed6621c2ad`, Tore grün; CI: Windows-Plattform rot (Kanal-Befehl), Behebung liegt zur Freigabe |
| App-Rahmen (#357) | `pr-357/stand` | `31748e9572`; der nächste folgt nach dem Umbau, mit #357 aus dem Hauptprojekt (`767f0cf2c9`) |
| Hauptprojekt | – | #369 `144f46ff5b`, #357 `767f0cf2c9`, #372 `473760af1e` |

## Vergebene Dateien

Was gerade jemand behebt und sonst niemand ändern soll: zurzeit nichts.

## Vereinbart

- **Lieferung:** Branch, voller Commit, Grundlage, Tickets, was geprüft ist und was nicht, je Betriebssystem. Jedes Ticket einzeln. Niemand wartet auf das Urteil; Befunde gehen vor.
- **Vor jedem Push** `npm run check:push -- --basis=<Commit, auf dem ihr aufsetzt>` mit Exit 0 (Nutzer, 28.12.). Ist ESLint auch so zu langsam, lasst nur diesen Teil weg und schreibt „ESLint offen“. Alles andere darin bleibt Pflicht.
- **Ein schwerer Lauf zugleich je Rechner.** Volle Suite, Windows und App-Tests startet der Delivery Manager in der CI des Forks.
- **Unteragenten** für unabhängige Teile, je mit eigenem Worktree und eigenen Dateien, so viele, wie Speicher und Kerne tragen (Nutzer, 27.12.). Die Qualität bleibt gleich.
- **Gemeinsamer Stand:** vor jedem neuen Ticket mergen, nie rebasen. Ändert er sich während einer Prüfung, trotzdem liefern und die Grundlage nennen. Auf `pr-369/stand-m3` und `pr-357/stand` pusht nur der Delivery Manager.
- **Fremder Bereich:** Eine kleine Ergänzung macht ihr selbst und nennt sie. Einen Umbau dort sprecht ihr vorher mit der Rolle ab.
- **Dateien, die alle ändern** (`docs/architecture.md`, `docs/breaking-changes.md`, Kataloge der Texte, `tests/lint/core-glieder-erlaubt.ts`, `tests/unit/main/app/face-examples.testutil.ts`, `tests/files/data-folder-operations.ts`): nur eigene Zeilen ergänzen, nichts umsortieren.
- **Nummern:** Entscheidungen (E…) und ADR vergibt nur der Delivery Manager, nächste freie sind E404 und ADR 0067. Tickets nehmen die nächste freie Nummer ihres Bereichs. `AGENT_API_VERSION` ändert nur er.
- **Qualität vor Tempo:** Alle Befunde werden behoben, auch kleine. Keine Regel wird gelockert, keine Erlaubnisliste verlängert.
- **Nur der Nutzer** gibt Übertrag, Mergen, Bereitsetzen, Veröffentlichen, Schließen von Tickets, Rechte, Push-Ziele und Geld frei, selbst in der Session, die es ausführt.
- **Öffentlich:** Der Fork ist für alle lesbar. Keine Zugangsdaten, privaten Angaben oder Pfade vom eigenen Rechner.

Weitere Vereinbarungen zum Ablauf stehen in [VERBESSERUNGEN.md](VERBESSERUNGEN.md); neue Beobachtungen gehen dorthin oder an `coach`.

## Wartet auf eine Entscheidung

- **Codex 2 übernimmt auch Git und Board** von der beendeten Umsetzung. Der Nutzer sagt es ihm selbst in seiner Session. Daran hängen git/09, 15, 16 und workflow-board/98; keines davon ist gerade an der Reihe.
- Alles Weitere steht im Improvement Backlog unter „Braucht den Nutzer“.
