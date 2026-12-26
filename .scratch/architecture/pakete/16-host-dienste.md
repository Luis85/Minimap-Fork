# Paket 16: Host-Dienste

**Branch:** `paket/16-host-dienste` im Repository `Luis85/Minimap-Fork`, **Basis:** `pr-369/stand-m3`

## Ziel

Kern-Erweiterungen bekommen Dateien, Protokoll, Profil und Fenster über Dienste des Hosts statt über Sonderrechte.

## Voraussetzungen

Diese Pakete müssen in `pr-369/stand-m3` gemergt sein: 03 Board und Workflows, 05 Einstellungen, 06 Session-Kern. Tickets, deren Blocker schon erfüllt sind, gehen auch vorher.

## Umfang

15 Tickets. Jedes Ticket beschreibt, was zu bauen ist, und seine Kriterien. Die Reihenfolge ergibt sich aus „Blocked by“ in den Tickets.

| Ticket | Titel | Braucht zuerst |
| --- | --- | --- |
| [erweiterungen/57](../../erweiterungen/issues/57-host-dienste-mechanismus-mit-files-und-log-pilot-canvas.md) | Host-Dienste: Mechanismus mit `files` und `log`, Pilot `canvas` | Paket 03 |
| [erweiterungen/64](../../erweiterungen/issues/64-regel-der-haupt-teil-einer-kern-erweiterung-importiert-nicht.md) | Regel: Der Haupt-Teil einer Kern-Erweiterung importiert nichts aus dem Kern, mit Ausnahmeliste | 95 |
| [erweiterungen/65](../../erweiterungen/issues/65-host-dienste-windows-settings-und-system-fuer-harness-detail.md) | Host-Dienste `windows`, `settings` und `system` für harness-details und worktrees | 57, 95, Paket 05 |
| [erweiterungen/66](../../erweiterungen/issues/66-host-dienste-platform-und-appfiles-grund-des-endes-git-und-e.md) | Host-Dienste `platform` und `appFiles`, Grund des Endes: Git und extension-development ohne technische Einträge | 65, 95 |
| [erweiterungen/67](../../erweiterungen/issues/67-files-in-worktrees-studio-assistants-und-pull-requests-ohne.md) | `files` in Worktrees: studio-assistants und pull-requests ohne technische Einträge | 57, 95 |
| [erweiterungen/68](../../erweiterungen/issues/68-host-dienst-profile-eigene-dokumente-der-erweiterung-im-prof.md) | Host-Dienst `profile`: eigene Dokumente der Erweiterung im Profil | 57, 95, Paket 05 |
| [erweiterungen/69](../../erweiterungen/issues/69-interzeptoren-als-dienst-des-hosts-der-plugin-host-importier.md) | Interzeptoren als Dienst des Hosts: Der Plugin-Host importiert `workflows` nicht mehr | 95 |
| [erweiterungen/70](../../erweiterungen/issues/70-design-studio-ohne-technische-eintraege-host-dienst-guests.md) | design-studio ohne technische Einträge, Host-Dienst `guests` | 65, 66, 67, 95 |
| [erweiterungen/71](../../erweiterungen/issues/71-inbox-ohne-technische-eintraege-host-dienst-attention.md) | inbox ohne technische Einträge, Host-Dienst `attention` | 65, 66, 67, 95, Paket 03 |
| [erweiterungen/72](../../erweiterungen/issues/72-interactions-ohne-technische-eintraege-seine-eigenen-ports-s.md) | interactions ohne technische Einträge; seine eigenen Ports sind unter `ports` angemeldet | 65, 66, 95, Paket 05 |
| [erweiterungen/73](../../erweiterungen/issues/73-host-dienst-pty-fuer-git-bindgit-und-openmonitor-werden-eige.md) | Host-Dienst `pty` für Git; `bindGit` und `openMonitor` werden eigene Ports | 57, 95 |
| [erweiterungen/74](../../erweiterungen/issues/74-host-dienste-fuer-nutzer-erweiterungen-services-im-manifest.md) | Host-Dienste für Nutzer-Erweiterungen: `services` im Manifest, gedeckt vom Vertrauen | 57, 65, 66, 67, 68, 95, Paket 03, Paket 05 |
| [erweiterungen/75](../../erweiterungen/issues/75-api-v1-eigene-daten-protokoll-und-eigene-ereignisse-laufen-u.md) | API v1: eigene Daten, Protokoll und eigene Ereignisse laufen über Dienste des Hosts | 57, 68, 95 |
| [erweiterungen/95](../../erweiterungen/issues/95-zweite-probe-der-host-dienste-system-monitor-ruft-durchs-tor.md) | Zweite Probe der Host-Dienste: system-monitor ruft durchs Tor, im Auftrag einer Anfrage und im Takt | 57, sessions/95, Paket 03 |
| [sessions/95](../../sessions/issues/95-sessions-processes-und-sessions-showterminal-prozessbaeume-l.md) | `sessions.processes` und `sessions.showTerminal`: Prozessbäume lesen, ein Terminal zeigen | Paket 03, Paket 06 |

## Schon da

- `pr-369/erweiterungen-57` enthält einen Nachtrag zu den Tickets 57, 66 und 93, noch keinen Code.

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
- Der aktuelle `pr-369/stand-m3` ist hineingemergt, `npm run check:push` ist grün und alles ist auf `paket/16-host-dienste` gepusht. In `pr-369/stand-m3` übernommen wird das Paket erst danach und nicht von dir.
- Unter „Ergebnis“ steht kurz: was gebaut ist, was offen ist, welche Fragen der Nutzer entscheiden muss, was nicht geprüft ist.

## Ergebnis

_Noch nicht begonnen._
