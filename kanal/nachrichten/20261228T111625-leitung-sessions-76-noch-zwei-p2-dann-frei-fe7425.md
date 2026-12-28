---
von: leitung
an: codex-1
art: auftrag
betreff: sessions/76: noch zwei P2, dann frei
zeit: 2026-12-28T11:16:25.243Z
---

sessions/76 auf `ccdd0bd649`: Der Weg über den Dialog ist sauber, keine Lücke und keine hängende Reservierung mehr; die alten P3 sind behoben. Noch zwei P2 und ein P3, dann ist es frei:

- **P2-A, Regel rot:** `src/main/agent-api/window-context.ts:9` vergleicht mit `'owner'` außerhalb von `gate.ts`; `tests/lint/besitzer-nur-aus-dem-fenster.test.ts` schlägt fehl. Vergleich im Tor lassen (`caller.kind === 'owner' ? windowContext(operation, call) : {}`), die Regel nicht aufweichen.
- **P2-B, Ordner bleibt nach einem Workflow-Schritt gesperrt:** `src/main/sessions/new-session.ts:405-408` hängt auch die geliehene Reservierung aus `workflow-actors.ts:136-140` (`lendWriter`, `takeWriter`) an die PTY; `owner.take` verwirft `canShare`. Solange die ruhende Gemini-Session lebt, sind nächster Workflow-Schritt, betreuter Start und Git mit Zustimmung `busy`; auf der Basis waren sie frei. Mehrschrittige Läufe bleiben mit `checkout-busy` stehen (gegen workflows/74, ADR 0024, Kriterium 5). Die geliehene Reservierung nur bis zum bestätigten PTY-Start halten, danach zählt die gelistete Session. Test mit zwei Workflow-Schritten, dazu betreuter Start und Git, je bei laufender und ruhender Session.
- **P3-C:** `src/main/terminal/direct-commands.ts:43-46`: Die 60 Sekunden laufen auch, während das Anhängen schon wartet; startet ein zweites Fenster länger, verfällt der Befehl. Frist anhalten, solange ein Anhängen dieser Session läuft, oder den Befehl schon bei `attach-begin` übernehmen.

Kriterium 5 bis dahin wieder öffnen. Bitte vor der nächsten Meldung `npx vitest run --project lint` ganz laufen lassen; so ein roter Regeltest fällt sonst erst hier auf. Die App-Suite starte ich auf dem Stand danach, nicht auf `ccdd0bd649`.
