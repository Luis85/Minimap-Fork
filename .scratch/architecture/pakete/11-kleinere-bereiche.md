# Paket 11: Kleinere Bereiche

**Branch:** `paket/11-kleinere-bereiche` im Repository `Luis85/Minimap-Fork`, **Basis:** `pr-369/stand-m3`

## Ziel

Die kleineren Bereiche stehen im Katalog: Anbieter und Kosten, Systemmonitor und Sandbox, Inbox, Autopilot, Releases und Azure DevOps.

## Voraussetzungen

Diese Pakete müssen in `pr-369/stand-m3` gemergt sein: 03 Board und Workflows, 06 Session-Kern. Tickets, deren Blocker schon erfüllt sind, gehen auch vorher.

## Umfang

19 Tickets. Jedes Ticket beschreibt, was zu bauen ist, und seine Kriterien. Die Reihenfolge ergibt sich aus „Blocked by“ in den Tickets.

| Ticket | Titel | Braucht zuerst |
| --- | --- | --- |
| [kosten/21](../../kosten/issues/21-anbieter-lesen-kontingente-vorgaben-konten-und-ollama.md) | Anbieter lesen: Kontingente, Vorgaben, Konten und Ollama | nichts |
| [kosten/22](../../kosten/issues/22-anbieter-und-kosten-schreiben-gewaehlter-anbieter-und-summen.md) | Anbieter und Kosten schreiben: gewählter Anbieter und Summen fürs Projekt | 24 |
| [kosten/24](../../kosten/issues/24-kosten-lesen-stand-preise-und-rechnerbezeichnung.md) | Kosten lesen: Stand, Preise und Rechnerbezeichnung | 21 |
| [kosten/25](../../kosten/issues/25-anbieter-und-kosten-nur-der-mensch-konten-vorgaben-preise-un.md) | Anbieter und Kosten, nur der Mensch: Konten, Vorgaben, Preise und Rechnerbezeichnung | 22, Paket 03 |
| [systemmonitor/12](../../systemmonitor/issues/12-sandbox-lesen-aenderungen-laufende-arbeit-verwaiste-und-umzu.md) | Sandbox lesen: Änderungen, laufende Arbeit, Verwaiste und Umzug | nichts |
| [systemmonitor/13](../../systemmonitor/issues/13-systemmonitor-lesen-messwerte-als-strom.md) | Systemmonitor lesen: Messwerte als Strom | 12 |
| [systemmonitor/14](../../systemmonitor/issues/14-sandbox-nur-der-mensch-anlegen-behalten-entfernen-und-umzug.md) | Sandbox, nur der Mensch: anlegen, behalten, entfernen und Umzug abbrechen | 13, Paket 03 |
| [agent-inbox/63](../../agent-inbox/issues/63-inbox-schreiben-chats-fragen-auftraege-und-lesestand.md) | Inbox schreiben: Chats, Fragen, Aufträge und Lesestand | 70 |
| [agent-inbox/64](../../agent-inbox/issues/64-inbox-betreiben-zustellung-profile-einrichtung-und-austausch.md) | Inbox betreiben: Zustellung, Profile, Einrichtung und Austausch | 63, Paket 03 |
| [agent-inbox/65](../../agent-inbox/issues/65-inbox-nur-der-mensch-zugriffe-entscheiden-und-rollen-freigeb.md) | Inbox, nur der Mensch: Zugriffe entscheiden und Rollen freigeben | 64, Paket 03 |
| [agent-inbox/70](../../agent-inbox/issues/70-inbox-lesen-chats-zustellungen-profile-und-auftraege.md) | Inbox lesen: Chats, Zustellungen, Profile und Aufträge | nichts |
| [always-on-agents/32](../../always-on-agents/issues/32-autopilot-lesen-konfiguration-stand-und-vorschau-fuer-pull-r.md) | Autopilot lesen: Konfiguration, Stand und Vorschau für Pull Requests | Paket 06 |
| [always-on-agents/33](../../always-on-agents/issues/33-autopilot-schreiben-auswahl-uebernehmen-und-ein-ticket-erneu.md) | Autopilot schreiben: Auswahl übernehmen und ein Ticket erneut starten | 32 |
| [always-on-agents/34](../../always-on-agents/issues/34-autopilot-nur-der-mensch-konfiguration-fortsetzen-und-stapel.md) | Autopilot, nur der Mensch: Konfiguration, Fortsetzen und Stapel für Pull Requests | 33, Paket 03 |
| [releases/14](../../releases/issues/14-releases-lesen-im-katalog.md) | Releases lesen: Stand, Beobachten und Vorschau im Katalog | Paket 03 |
| [releases/15](../../releases/issues/15-releases-schreiben-im-katalog.md) | Releases schreiben: anlegen, ändern und veröffentlichen im Katalog | 14, Paket 03 |
| [azure-devops/17](../../azure-devops/issues/17-azure-devops-lesen-im-katalog.md) | Azure DevOps lesen: Verbindung, Backlog und Teams im Katalog | nichts |
| [azure-devops/18](../../azure-devops/issues/18-azure-devops-verbinden-und-abrufen-nur-der-mensch.md) | Azure DevOps verbinden, trennen und abrufen im Katalog | 17, Paket 03 |
| [geteilte-domaene/18](../../geteilte-domaene/issues/18-projekt-kit-liest-pull-requests-aus-azure-devops.md) | Projekt-Kit liest Pull Requests aus Azure DevOps | nichts |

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
- Der aktuelle `pr-369/stand-m3` ist hineingemergt, `npm run check:push` ist grün und alles ist auf `paket/11-kleinere-bereiche` gepusht. In `pr-369/stand-m3` übernommen wird das Paket erst danach und nicht von dir.
- Unter „Ergebnis“ steht kurz: was gebaut ist, was offen ist, welche Fragen der Nutzer entscheiden muss, was nicht geprüft ist.

## Ergebnis

_Noch nicht begonnen._
