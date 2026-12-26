# Paket 18: Rahmen: Bausteine

**Branch:** `paket/18-rahmen-bausteine` im Repository `Luis85/Minimap-Fork`, **Basis:** `pr-357/stand`

## Ziel

Die übrigen Teile des Rahmens kommen aus Beiträgen: Hauptseiten, linke Leiste, Ribbon, Statusleiste, Titelzeile, Suche, Dialoge und Hinweise.

## Voraussetzungen

Diese Pakete müssen in `pr-357/stand` gemergt sein: 04 Rahmen: Ansichten. Tickets, deren Blocker schon erfüllt sind, gehen auch vorher.

Beginne erst, wenn das Entscheidungsticket [oberflaechen-architektur/39](../../oberflaechen-architektur/issues/39-weiter-oder-parken.md) („weiter oder parken“) vom Nutzer beantwortet ist. Fehlt die Antwort, halte an und frage.

## Umfang

12 Tickets. Jedes Ticket beschreibt, was zu bauen ist, und seine Kriterien. Die Reihenfolge ergibt sich aus „Blocked by“ in den Tickets.

| Ticket | Titel | Braucht zuerst |
| --- | --- | --- |
| [oberflaechen-architektur/27](../../oberflaechen-architektur/issues/27-main-pages-aus-dem-register.md) | `MainPages.vue` liest nur noch das Register | Paket 04 |
| [oberflaechen-architektur/28](../../oberflaechen-architektur/issues/28-linke-leiste-und-ribbon-aus-dem-register.md) | Linke Leiste und Ribbon aus dem Register | 27 |
| [oberflaechen-architektur/29](../../oberflaechen-architektur/issues/29-gemerkte-bereiche-offen.md) | Gemerkte Bereiche bleiben erhalten: `sidebarTabs`, `ribbonOrder` und `ribbonHidden` | nichts |
| [oberflaechen-architektur/30](../../oberflaechen-architektur/issues/30-ersetzen-je-ansichtstyp.md) | Ersetzen je Ansichtstyp: `replaces` | Paket 04 |
| [oberflaechen-architektur/31](../../oberflaechen-architektur/issues/31-explorer-zieht-vollstaendig-um.md) | Explorer zieht vollständig um | 28, Paket 04 |
| [oberflaechen-architektur/32](../../oberflaechen-architektur/issues/32-kosten-vollstaendig-und-ersetzbar.md) | Kosten zieht vollständig um, die Seite ist ersetzbar | 27, 30, Paket 04 |
| [oberflaechen-architektur/33](../../oberflaechen-architektur/issues/33-probe-erweiterung-ribbon-und-ersetzung.md) | Probe-Erweiterung, Teil 2: Ribbon-Bereich und Ersetzung | 28, 30, 32, Paket 04 |
| [oberflaechen-architektur/40](../../oberflaechen-architektur/issues/40-statusleiste-aus-beitraegen.md) | Statusleiste aus Beiträgen | nichts |
| [oberflaechen-architektur/41](../../oberflaechen-architektur/issues/41-titelzeile-behaelter-fuer-kern-erweiterungen.md) | Titelzeile: ein Behälter für Kern-Erweiterungen | nichts |
| [oberflaechen-architektur/42](../../oberflaechen-architektur/issues/42-quellen-der-suche-als-beitrag.md) | Quellen der Suche als Beitrag der Bereiche | nichts |
| [oberflaechen-architektur/43](../../oberflaechen-architektur/issues/43-ein-wirt-fuer-dialoge-hinweise-fehler.md) | Ein Wirt des Rahmens für Dialoge, Hinweise und Fehler | nichts |
| [oberflaechen-architektur/72](../../oberflaechen-architektur/issues/72-stapel-des-fensters-aus-beitraegen.md) | Stapel des Fensters aus Beiträgen | nichts |

## Auftrag

Setze das ganze Paket um. Wie du vorgehst, womit du arbeitest und in welchen Schritten, entscheidest du. Der Skill `factory` wird dafür nicht verwendet.

1. Hole `pr-357/stand` und merge ihn in diesen Branch. Brauchst du etwas aus dem Umbau, merge dazu `pr-369/stand-m3`.
2. Lies `AGENTS.md`, `docs/architecture.md`, den Plan ([App-Rahmen als reine Hülle](../../oberflaechen-architektur/specs/app-rahmen-als-huelle.md) und [Zielarchitektur](../../architecture/specs/zielarchitektur.md)) und die Tickets. Für Codex gilt zusätzlich `docs/agents/codex.md`.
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
- `npm run check`, `npm run quality:change -- --base origin/pr-357/stand` (oder wie dein Remote für den Fork heißt) und die betroffenen E2E-Tests (`node tests/e2e/run.mjs --affected`) sind grün. Was du nicht prüfen konntest, etwa ein anderes System, steht dabei.
- Der aktuelle `pr-357/stand` ist hineingemergt, `npm run check:push` ist grün und alles ist auf `paket/18-rahmen-bausteine` gepusht. In `pr-357/stand` übernommen wird das Paket erst danach und nicht von dir.
- Unter „Ergebnis“ steht kurz: was gebaut ist, was offen ist, welche Fragen der Nutzer entscheiden muss, was nicht geprüft ist.

## Ergebnis

_Noch nicht begonnen._
