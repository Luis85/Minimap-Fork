# Arbeitspakete neben Codex

Stand 01.01.2027 auf `main` `5f8ed821fb`, abgeglichen mit allen offenen Pull Requests im Hauptprojekt und im Fork.

Der Nutzer hat entschieden: Codex arbeitet unabhängig weiter. Diese Pakete sind für die anderen Factories. Wer welches nimmt, entscheidet der Delivery Manager. Merge und Veröffentlichen gibt nur der Nutzer frei.

## Was schon vergeben ist

| Wer | Woran | Pull Requests |
| --- | --- | --- |
| Codex | Session-Dienst (sessions/105 bis 109), Cloud-Sessions, Plugin- und Umgebungsdienst, Inspector | Fork #26, #30, #34, #38, #39, #40 |
| Codex | Gemeinsamer Release-Stand, Updates, Feedback (release/08), native-agent-sessions/122 und 127 | #428, Fork #41 |
| Umsetzung | dateien/95 | Fork, Branch `feature/dateien-95` |
| UX | Status, neuer Chat, wer arbeitet (sessions/129 bis 137, Entwürfe) | `arbeit/ux-zielbild-session` |
| Delivery System | Regeln, Skills, Kanal | Fork #9 bis #11, #13, #14 |

**Diese Stellen gehören gerade Codex:** `src/main/sessions/`, `src/main/terminal/`, `src/main/autopilot/`, `src/main/app/`, `src/main/ipc/routes/native.ts`, `src/main/agents/`. Wer dort etwas ändern muss, fragt vorher im Kanal.

**Grün und bereit, wartet auf das Ja des Nutzers:** #462, #463, #464, #465. Paket 1 beginnt am besten nach #462 und #463, weil beide das Eingabefeld und die Chatansicht am Handy ändern.

## Reihenfolge

| Nr. | Paket | Für | Tickets, in dieser Folge | Kann beginnen |
| --- | --- | --- | --- | --- |
| 1 | Chat am Handy fertig machen | 0.1.0 | siehe unten | 370, 436 und 465 sofort, der Rest nach #462 und #463 |
| 2 | Veröffentlichen aus Minimap | 0.1.0 | release-workflow/04 → releases/13 → release/02 | sobald die Zuständigkeit mit Codex 2 geklärt ist |
| 3 | Server dauerhaft betreiben | 0.1.0 | remote-control/510 → 366 → 511, danach 512 → 513 | sofort, mit Absprache zu `src/main/app/` |
| 4 | Nächtliche Prüfungen grün | 0.1.0 | testarchitektur/90, dann die Pakete 2, 6 und 7 aus #443 | sofort, nach Absprache in #443 |
| 5 | Fehler der App als Ereignisse | 0.1.0 | remote-control/311, nur Teil 1 | sofort |
| 6 | Agenten finden sich zurecht | danach | agenten-zugriff/79 → agent-experience/03 → agenten-zugriff/80, 81 | sofort |
| 7 | Verlauf und Beschreibungen lesbar | 0.1.2 | remote-control/438 → 439; 442; 448 | 438 und 442 sofort; 448 und 439 nach Paket 1 |
| 8 | Model-Router, erster Schritt | danach | agent-providers/47 → 48 | sofort |
| 9 | Recherche zu Rechten | danach | agentenrechte/02 | sofort |

Höchstens drei Pakete gleichzeitig. Die Pakete für 0.1.0 gehen vor; fehlt dort gerade Platz für einen weiteren Schreiber, sind 6, 8 und 9 die unabhängigsten.

## Die Pakete

### 1. Chat am Handy fertig machen

Phase E aus dem Release-Plan. Vier Pull Requests. Die ersten zwei nacheinander, weil sie sich die Chatansicht teilen:

1. **Eingabefeld und Kopf:** remote-control/356, 351, 353, 384. Worktree und Pull Request in Zeile 1 gehören nicht dazu (352, nach 0.1.0).
2. **Laden, Wiederöffnen, Senden:** remote-control/339, 357, 358.
3. **Listen:** remote-control/436, 465. Unabhängig, darf neben 1 oder 2 laufen.
4. **Zugangsdaten:** remote-control/370. Unabhängig und sofort möglich. Minimap fragt bei solchen Dateien immer einzeln, auch bei „Alles erlauben“ (Nutzer, 01.01.2027). Braucht eine unabhängige Sicherheitsprüfung.

**Überschneidung:** #463 (`SessionView.vue`, `ComposerDock.vue`), #428 (`ChatMessage.vue`, `HistoryRow.vue`).

**Fertig, wenn:** Bilder bei 320 und 390 Pixel vorliegen und der Nutzer es am iPhone bedient hat.

**Nicht in diesem Paket, aber in Phase E:** remote-control/398 ändert Dateien, an denen Codex arbeitet, und der Rest von 430 (Quiz, zusammengesetzte Fragen) ist noch nicht in Tickets geschnitten.

### 2. Veröffentlichen aus Minimap

Pflicht für 0.1.0, vom Nutzer am 01.01.2027 entschieden. Release-Entwurf, Freigabe und Veröffentlichung gehen ganz in Minimap. Grundlage ist der Release-Stand (#428, Fork #41), nicht `main`.

**Vor dem Bau:** release-workflow/04 und releases/13 stehen auf `needs-triage`. Zu klären sind Freigabe, Wiederaufnahme nach einem Abbruch und der getrennte Update-Feed für die Generalprobe.

**Fertig, wenn:** Der ganze Weg in einem freigegebenen Testrepository einmal gelungen und einmal absichtlich gescheitert ist.

### 3. Server dauerhaft betreiben

Der Server läuft im Hintergrund, sagt seinen Stand und startet als Dienst. 510 bis 513 hat der Nutzer am 30.12.2026 freigegeben. 511 folgt nach 366, weil sein letztes Kriterium den Dienst braucht. Für 0.1.0 zählen 510, 366 und 511; 512 und 513 dürfen danach kommen. Das Einrichten auf dem Rechner des Nutzers braucht ein eigenes Ja.

**Überschneidung:** `src/main/app/serve-core.ts` mit #428 und Fork #34.

### 4. Nächtliche Prüfungen grün

release/01 verlangt den nächtlichen Lauf unter Windows und Linux grün am Release-Commit. macOS hält 0.1.0 nicht auf, die übrigen Pakete aus #443 kommen danach. Keinen Test abschalten und keine Frist nur anheben.

### 5. Fehler der App als Ereignisse

Nur Teil 1 mit den vier Punkten. Vorher den Nachtrag zu ADR 0027 und die Hinweise des Architekten ganz lesen (Kanal, `20261229T021234-architekt-311-…`).

### 6. Agenten finden sich zurecht

Zuerst der Eventkatalog, dann die knappe Suche: Beide ändern dieselben festen Werkzeuge, darum eine Factory. 80 und 81 stehen noch auf `needs-triage`.

**Überschneidung:** neue Einträge in `kernel-operations.ts` mit mehreren offenen Pull Requests; kleine Textkonflikte sind zu erwarten.

### 7. Verlauf und Beschreibungen lesbar

Bau als Entwurf, Merge nach 0.1.0. Für 438 und 439 zuerst ein kurzes Bild mit künstlichen Befehlen zeigen. 439 und #462 ändern beide `ApprovalBox.vue`.

### 8. Model-Router, erster Schritt

Zwei reine Bausteine ohne Oberfläche. agent-providers/49 bis 53 warten auf Triage.

### 9. Recherche zu Rechten

Nur lesen und belegen, kein Bau. agentenrechte/01 und agent-inbox/73 gehören fachlich dazu, brauchen aber Läufe mit echten Anbietern und damit ein eigenes Ja des Nutzers.

## Für UX

Nach Vorrang, jeweils zuerst ein Clickdummy:

1. Ein Status, ein Wort: sessions/129 und 130 mit remote-control/346 und 347
2. Neues Projekt vom Handy: remote-control/338 und 441, dazu 463 und 464 im selben Entwurf
3. Erstelltes in der Inbox prüfen: remote-control/437
4. Ansichten im Backlog: remote-control/451 bis 456
5. Smart Nodes auf dem Whiteboard, noch ohne Ticket; Wirkung nur auf dem Board

## Gebaut, Belege fehlen

Diese Änderungen liegen laut ihren Pull Requests in `main`, ihre Tickets sind aber nicht abgehakt: dateien/99 und 101, native-agent-sessions/120 und 121 (#415), infrastructure/45 (#429). Bei Codex gilt dasselbe für sessions/105 bis 109 und architecture/168; das trägt Codex selbst nach.
