# 42: Ereignisse abonnieren für Aufrufer des Katalogs

**What to build:** Ein Aufrufer des Katalogs abonniert die Ereignisse seines Ordners aus dem Ereigniskatalog als Strom und holt Verpasstes nach.

**Type:** task

**Blocked by:** 38, 39, 44

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 1 · Entscheidungen 31, 107

**Anforderungen:** A5, A22

Der Ereigniskatalog folgt ADR `0027-ereignisse-als-typisierter-strom-mit-journal`; heute gibt es `events.subscribe`, `events.ack` und `events.since` nur im Fenstervertrag. Der Strom steht im Katalog des Kerns (E146). Geteilte Dateien: `src/shared/agent-api/kernel-operations.ts`, `src/main/agent-api/handlers.ts` und die Zeile `AGENT_API_VERSION` in `src/shared/agent-api/define-operation.ts` (nach #351 `1.3`; eine neue Operation erhöht die Nebennummer) mit 34, 39, 44, 45 und workflow-board/67. Reihenfolge der Schreiber an diesen Dateien, als Blocker gesetzt: 34, 39, workflow-board/67, 45, 44, 42. Der Blocker 44 steht nur für diese Reihenfolge; 39 nennt den Strom mit seiner Art.

## Abnahmekriterien

- [x] Der Strom liefert nur Ereignisse des Ordners des Aufrufers und nur die Arten, die der Ereigniskatalog für Aufrufer von außen freigibt; Stufe `see`.
  - Prüfung: critical · Test mit zwei Ordnern: kein Ereignis des anderen Ordners kommt an · manual
  - Beleg: test · `tests/unit/main/agent-api/events/event-handlers.test.ts`: kein Ereignis des anderen Ordners, nur freigegebene Arten, ohne „Sehen“ kein Strom; Datenordner: `entries.platform.test.ts` · 626ebaa6
- [x] Mit einer Folgenummer holt der Aufrufer Verpasstes aus dem Journal nach; liegt sie zu weit zurück, antwortet der Strom mit `missed` und einer neuen Momentaufnahme.
  - Prüfung: standard · Test mit Journal aus `tests/fakes/` · manual
  - Beleg: test · `event-handlers.test.ts` mit `memoryJournal`: Nachholen ohne Lücke und Doppeltes, `missed` bei fremder oder zu alter Kennung · 626ebaa6
- [ ] Das Abonnement läuft ohne Fenster; der leere Platzhalter für den Client `local` in `src/main/app/headless.ts` entfällt.
  - Prüfung: standard · Test im Zusammenbau ohne Fenster · manual

## Comments

- 2026-12-26 (Bau):
  - **Operation:** `events.subscribe`, ein Strom mit `see`. Die erste Momentaufnahme nennt den Cursor und mit `after` die verpassten Ereignisse, höchstens eine Seite des Journals (500); waren es mehr, ist der Stand `missed`.
  - **Freigegebene Arten:** `forCallers` am Katalog; voreingestellt ist zu. Frei sind Sessions, Tickets, Dateien, Umgebung, Workflows, Git, Worktrees, Canvas, Inbox und Pull Requests. Zu bleiben `access.*` (spricht über andere Aufrufer), `extension.*`, `mcp-endpoint.*`, `system-monitor.*`, `terminal.*` und `interactions.*`. Dieselbe Regel gilt für Fenster und Erweiterungen; erweiterungen/54 und 62 entscheiden, was dort dazukommt.
  - **Grenze:** `session.ended` und `terminal.ended` tragen keine Umgebung und kommen darum bei niemandem an.
  - **Offen, drittes Kriterium:** Der Strom braucht kein Fenster. Der Platzhalter `local` in `headless.ts` hält noch die Abos von Board, Worktrees und Autopilot in `minimap autopilot`; er fällt, sobald workflow-board/71 und 77 sie an die Umgebung hängen.
- 2026-12-26 (Nacharbeit zum dritten Kriterium nach workflow-board/71 und 77): Der erste Teil gilt. Board, Worktrees und Wächter von `minimap autopilot` hängen an der Umgebung, und das Abonnement läuft ohne Fenster: `tests/unit/main/app/serve-core.events.test.ts` (Client-Token, `events subscribe`, ein geändertes Ticket kommt an, das eines fremden Ordners nicht). Der Platzhalter `local` bleibt, aber nur noch als Halter der Reservierung beim Ticketstart: `beginStart` (`src/main/terminal/terminals.ts`) und `ownerOf` (`src/main/autopilot/start-ticket.ts`) führen den Start auf eine Verbindung zurück, und daran hängt, dass nie zwei Prozesse in eine Session schreiben. Ihn zu ersetzen heißt, den Besitzer dieser Reservierung zu ändern. Darum bleibt das Kriterium offen. Empfehlung: eigenes Ticket im Bereich Autopilot, dann hier abhaken.
