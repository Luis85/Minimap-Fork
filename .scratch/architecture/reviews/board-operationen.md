# Paket workflow-board/67: `board.show`, `board.create-ticket`, `board.move-ticket`

Geprüft: `git diff aa1d7b9ca...e456dabc1`, 4287deee4 und Merge 26e0fadf6 auf `26e0fadf6303dd9993472a9c32e6b775da93a50a` (`pr-369/workflow-board-67`, enthält stand-m2 6195ca05c und 39), 25. Dezember 2026. Zwei Prüfer, ein Gegenprüfer.

**Urteil: hält wegen vier P1.** Erfüllt und mit Gegenproben belegt: Kriterium 1, 4, 5, 6 (echte gleichzeitige Schreiber auf echten Dateien, ohne Warteschlange oder Versionsprüfung rot). Verfehlt: 2, 3, 7. Die Byte-Gleichheit läuft wirklich gegen die Fensterroute. `events.real-git` und `package-sources` sind auch vor dem Paket rot. Ohne Befund: CRLF, BOM, Rechte, Pfadausbruch, Verweise nach außen, `queueKey` auf Linux.

## P1

| ID | Owner | Verletzte Regel | Beleg (nachgestellt durch das Tor) | Vorschlag |
| --- | --- | --- | --- | --- |
| BOARD67-1 | improvement | Verschieben wie das Ziehen im Fenster (Kriterium 3): In einem eingestellten Feature ist nichts verschiebbar | `spec.md` mit `sunset`, `column: build` antwortet `ok` und schreibt `stage: build`. `src/shared/workflow/apply-change.ts` (`moveToStage`, `factsNeeded`) holt `sunset` nur für den Status; das Fenster sperrt es in `board-view.ts:48` und `use-board-drag.ts`. Die API v1 hat dieselbe Lücke | `sunset` auch für die Spalte prüfen, für alle Wege; Test mit `column` |
| BOARD67-2 | improvement | Ein neues Ticket ist `needs-triage`, und kein Agent schließt: Text darf weder Status noch Blocker, Typ oder Haken setzen | `src/shared/workflow/new-markdown.ts:69` glättet nur `\n`. Mit `\r`, U+2028 oder U+2029 in `description` entsteht ein Ticket mit `resolved`, `wontfix` oder `claimed` und fremden Blockern; ein so geschlossenes Ticket zählt als erledigter Blocker | alle Zeilentrenner glätten, `sectionBody` ebenso; Test je Trenner |
| BOARD67-3 | improvement | Ein Ticket, das nicht auf dem Board steht, ist `not-found`; `wontfix` nimmt nur der Mensch zurück | `src/main/agent-api/board/handlers.ts:140-176`, `declined` sucht den Pfadtext im Board, und ein Fehltreffer gilt als „nicht abgelehnt“. Echt nachgestellt: `.scratch/ideen/…`, `.scratch/.weg/…` und das 2001. Ticket eines Features werden geschrieben, auch aus `wontfix` heraus. Mit nachgestelltem Dateisystem ohne Groß/klein ebenso `.scratch/Terminal/…` | am gelesenen Ticket während des Schreibens prüfen (Haken `prepare` in `updateTicket`), nur Tickets des Boards annehmen; Test je Fall |
| BOARD67-4 | merge-koordinator | Kriterium 7: `AGENT_API_VERSION` steigt um eine Nebennummer | bleibt 1.7, zuletzt gehoben mit agenten-zugriff/34. Überholt ist im Ticket nur die Zahl 1.3. Regel im Plan (Geteilte Dateien des Katalogs): Der Orchestrator hebt sie einmal je Welle beim Zusammenführen. „Einmal je nicht ausgeliefertem Umbau“ steht nirgends | beim Zusammenführen dieser Welle auf 1.8 heben, Ticketkommentar berichtigen. Oder der Nutzer entscheidet die andere Regel |

## P2, owner improvement

- **BOARD67-5:** *Eine gekürzte Antwort sagt es.* `board.show` lässt ab 2000 Tickets je Feature und 500 Features still weg (`read.ts:194`, `:253`).
- **BOARD67-6:** *Wie im Fenster.* Die eigene Spalte schreibt trotzdem `stage`; danach folgt das Ticket seinem Status nicht mehr.
- **BOARD67-7:** *Ein Grund sagt, was fehlt.* Ein Feature nur im Worktree ergibt beim Anlegen `board-unavailable` statt `not-found`.
- **BOARD67-8:** Die Beschreibung nennt `ticket-closed` für `wontfix` ohne die Einschränkung auf den Status.
- **BOARD67-9:** *`ok` heißt brauchbares Ergebnis.* Ein NUL-Zeichen in Titel oder Beschreibung legt ein unlesbares Ticket an.
- **BOARD67-10:** *Wer mit eingeschränktem Blick schreibt, sagt es.* Ohne Fenster kennt das Board keine Worktrees: Eine dort vergebene Nummer wird doppelt vergeben, ein Wechsel im Hauptordner bleibt im Fenster unsichtbar. Nur `board.show` nennt die Grenze. Vorschlag: Feld in der Antwort, Satz in beiden schreibenden Beschreibungen.

## Fragen, die Plan und Ticket nicht tragen

1. Soll `wontfix` dauerhaft strenger sein als Schließen? E159 lässt `resolve` später für alle mit `control` zu.
2. Reicht ohne Fenster die genannte Grenze, oder soll `board.move-ticket` ablehnen, wenn es die Worktrees nicht kennt?
3. Gilt die Nebennummer je Welle oder je nicht ausgeliefertem Umbau?

Nicht geprüft: E2E, echtes Windows und macOS, Absturz mitten im Schreiben.
