# Paket 03: Board und Workflows

**Branch:** `paket/03-board` im Repository `Luis85/Minimap-Fork`, **Basis:** `pr-369/stand-m3`

## Ziel

Board und Workflows sind über den Katalog lesbar und änderbar, für das Fenster, die CLI und Agenten auf demselben Weg. Was nur der Mensch auslösen darf, weist das Tor für alle anderen ab.

## Voraussetzungen

Keine, das Paket kann sofort beginnen.

## Umfang

23 Tickets. Jedes Ticket beschreibt, was zu bauen ist, und seine Kriterien. Die Reihenfolge ergibt sich aus „Blocked by“ in den Tickets.

| Ticket | Titel | Braucht zuerst |
| --- | --- | --- |
| [agenten-zugriff/42](../../agenten-zugriff/issues/42-ereignisse-abonnieren-fuer-aufrufer-des-katalogs.md) | Ereignisse abonnieren für Aufrufer des Katalogs | 44 |
| [agenten-zugriff/44](../../agenten-zugriff/issues/44-was-nur-der-mensch-ausloest-abweisung-am-tor.md) | Was nur der Mensch auslöst: Abweisung am Tor | nichts |
| [agenten-zugriff/48](../../agenten-zugriff/issues/48-erweiterungen-am-tor-art-plugin-aufrufer-einer-kern-erweiter.md) | Erweiterungen am Tor: Art `plugin`, Aufrufer einer Kern-Erweiterung, Feld `calls` | 44 |
| [workflow-board/71](../../workflow-board/issues/71-board-lesen-board-konfiguration-vorlagen-und-projektkarte.md) | Board lesen: Board, Konfiguration, Vorlagen und Projektkarte | nichts |
| [workflow-board/72](../../workflow-board/issues/72-board-schreiben-tickets-aendern.md) | Board schreiben: Tickets ändern | 73 |
| [workflow-board/73](../../workflow-board/issues/73-workflows-lesen-bibliothek-fassungen-export-und-zustand-als.md) | Workflows lesen: Bibliothek, Fassungen, Export und Zustand als Skill | 79 |
| [workflow-board/75](../../workflow-board/issues/75-die-ruecknahme-der-schnellen-abnahme-haengt-an-der-umgebung.md) | Die Rücknahme der schnellen Abnahme hängt an der Umgebung, nicht an der Verbindung | nichts |
| [workflow-board/77](../../workflow-board/issues/77-der-monitor-der-workflow-laeufe-lebt-mit-der-umgebung-nicht.md) | Der Monitor der Workflow-Läufe lebt mit der Umgebung, nicht mit einem Fenster | nichts |
| [workflow-board/78](../../workflow-board/issues/78-start-und-steuerung-der-workflow-laeufe-nehmen-umgebung-und.md) | Start und Steuerung der Workflow-Läufe nehmen Umgebung und Aufrufer, kein Fenster | 77 |
| [workflow-board/79](../../workflow-board/issues/79-board-lesen-belege-rueckgaben-pruefablauf-und-auftrag-eines.md) | Board lesen: Belege, Rückgaben, Prüfablauf und Auftrag eines Tickets | 71 |
| [workflow-board/80](../../workflow-board/issues/80-board-schreiben-features-und-epics.md) | Board schreiben: Features und Epics | 72 |
| [workflow-board/81](../../workflow-board/issues/81-board-schreiben-konfiguration-session-vorlagen-und-pruefverl.md) | Board schreiben: Konfiguration, Session-Vorlagen und Prüfverlauf | 80 |
| [workflow-board/82](../../workflow-board/issues/82-board-schreiben-belege-pruefablauf-pruefnotizen-und-ruecknah.md) | Board schreiben: Belege, Prüfablauf, Prüfnotizen und Rücknahme | 81, 75 |
| [workflow-board/83](../../workflow-board/issues/83-board-und-workflows-ticketdatei-eines-worktrees-zeigen-assis.md) | Board und Workflows: Ticketdatei eines Worktrees zeigen, Assistent der Workflows fragen | 82 |
| [workflow-board/84](../../workflow-board/issues/84-board-anforderungen-importieren.md) | Board: Anforderungen importieren | 83 |
| [workflow-board/85](../../workflow-board/issues/85-workflows-schreiben-anlegen-speichern-veroeffentlichen-und-l.md) | Workflows schreiben: anlegen, speichern, veröffentlichen und löschen | 84 |
| [workflow-board/86](../../workflow-board/issues/86-board-abnahme-autopilot-marke-und-unabhaengige-pruefung-nur.md) | Board: Abnahme, Autopilot-Marke und unabhängige Prüfung, nur der Mensch | agenten-zugriff/44, 85, 75 |
| [workflow-board/87](../../workflow-board/issues/87-workflows-workflow-als-skill-schreiben-nur-der-mensch.md) | Workflows: Workflow als Skill schreiben, nur der Mensch | agenten-zugriff/44, 86 |
| [workflow-board/88](../../workflow-board/issues/88-workflow-laeufe-lesen-laeufe-ausloeser-wirkungsplan-und-bele.md) | Workflow-Läufe lesen: Läufe, Auslöser, Wirkungsplan und Belegbasis | 73, 77 |
| [workflow-board/89](../../workflow-board/issues/89-workflow-laeufe-rechte-erteilen-und-entziehen-geheimnis-spei.md) | Workflow-Läufe: Rechte erteilen und entziehen, Geheimnis speichern, Auslöser aktivieren, nur der Mensch | agenten-zugriff/44, 88, 78 |
| [workflow-board/90](../../workflow-board/issues/90-workflow-laeufe-schreiben-starten-wiederholen-probelauf-und.md) | Workflow-Läufe schreiben: starten, wiederholen, Probelauf und Auslöser | 89 |
| [workflow-board/91](../../workflow-board/issues/91-workflow-laeufe-schreiben-einen-lauf-steuern.md) | Workflow-Läufe schreiben: einen Lauf steuern | 90 |
| [geteilte-domaene/11](../../geteilte-domaene/issues/11-minimap-schreibt-das-projekt-kit-auf-klick-ins-projekt.md) | Minimap schreibt das Projekt-Kit auf Klick ins Projekt | agenten-zugriff/44 |

## Schon da

- Gebaut, noch nicht unabhängig geprüft: `pr-369/workflow-board-75` und `pr-369/agenten-zugriff-44`.
- agenten-zugriff/44, 48 und 42 ändern dieselben Dateien am Tor, am besten nacheinander in dieser Folge. workflow-board/71, 79 und 73 bilden ebenfalls eine Kette, 71 ist das riskanteste Ticket.
- workflow-board/74 und 76 sind schon im Stand, aber noch ohne Urteil einer Prüfung. Findest du dort Fehler, behebe sie.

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
- Der aktuelle `pr-369/stand-m3` ist hineingemergt, `npm run check:push` ist grün und alles ist auf `paket/03-board` gepusht. In `pr-369/stand-m3` übernommen wird das Paket erst danach und nicht von dir.
- Unter „Ergebnis“ steht kurz: was gebaut ist, was offen ist, welche Fragen der Nutzer entscheiden muss, was nicht geprüft ist.

## Ergebnis

Stand 26. Dezember 2026. Vier Tickets ruhen, weil der Server für Remote Control vorgeht (Nutzer, 26.12.).

**Gebaut, unabhängig geprüft, in der Prüfspalte:** agenten-zugriff/44 und 48, geteilte-domaene/11, workflow-board/72, 73, 75, 77, 78, 80 bis 83 und 88 bis 91.

**Gebaut, ein Kriterium offen:** workflow-board/71 und 79 („Vor dem Bau bestätigt“, geprüft wurde während des Baus), agenten-zugriff/42 (Platzhalter `local` in `headless.ts`, Empfehlung im Ticket).

**Ruht, noch nicht in diesem Branch:** workflow-board/84 und 85 sind gebaut und geprüft, drei Befunde sind offen; 86 ist angefangen, 87 nicht begonnen. `workflow.decide`, schnelle Abnahme, die Marken `autopilot` und `fastlane`, der Import und das Schreiben der Workflows gehen darum weiter nur über das Fenster.

**Vom Nutzer entschieden:** E311 bis E319.

**Fragen, je mit Empfehlung im Ticket:** Prüfnotizen von Agenten (82), eigenes Ticket für große Eingaben (72, 82), Stand der Konfiguration über MCP lesen (81), Ticketkopie in einem neuen Feld öffnen (83).

**E2E** auf `b3f96214` (Linux, Stufe `fake`, deutsch): Journeys 01, 05, 07 und 14, 55 von 55; zwei Fälle mit Schreibschutz nur ohne die Sonderrechte von root.

**Nicht geprüft:** Windows, macOS, gepackte App, Stufe `real`, `npm run check` als Ganzes.
