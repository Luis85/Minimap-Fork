---
stage: backlog
---
# 27: Prüf-Domäne des Workflows von der Inbox lösen

**What to build:** Der Workflow hat ein eigenes Modell für die Gespräche der Prüfung eines Tickets (Rückgabe, Abnahme, Notizen, offene Fragen) und liest sie über die Fähigkeit `review-threads` aus [26](26-faehigkeiten-statt-einzel-haken.md), nicht über Typen und Funktionen der Inbox. Das Board ist fester Kern, die Inbox eine abschaltbare Erweiterung (Q11); heute hängt der Kern an ihr. Abgespalten aus dem Review der Erweiterungs-Architektur vom 18. Dezember 2026 (Befund 5).

**Type:** task

**Blocked by:** 22, 26

**Status:** needs-triage

Plan: [spec.md](../spec.md) (Q2, Q11), [Architektur](../specs/architektur.md) §3 (Zeile „Verdrahtung in `compose.ts`“), `.fallowrc.main.jsonc:106`, `src/main/workflow/`, `src/shared/workflow/`, `src/shared/agent-inbox/`.

## Entscheidungen

Vorschläge aus dem Review vom 18. Dezember 2026, offen zur Abnahme durch den Nutzer; nichts davon ist schon entschieden. Befunde am Code tragen Pfad und Zeile.

1. Befund am Code. Der Workflow importiert die Domäne der Inbox an mehr Stellen, als das Review nannte:
   - `src/main/workflow/review-threads.ts:6-8` (`review-thread`, `chat-writes`, `reviewLinks`, `InboxCoordinator`), `review-parts.ts:4` (`InboxCoordinator`, `InboxReadModel`), `quick-check.ts:7` (`openQuestions`);
   - `src/main/workflow/return-sources.ts` importiert nichts aus der Inbox direkt, nur über `./review-threads` und `./review-parts` (Zeile 17-18);
   - `src/shared/workflow/recheck.ts:1`, `return-history.ts:2-3`, `review-handoff.ts:5-6` (`thread`, `inboxMessage`, `InboxMessage`);
   - Renderer: `src/renderer/src/stores/review-chat.ts:3, 5`, `components/workflow/ReviewChatMessage.vue:4, 6, 9` (auch die Komponente `InboxMessageDeliveries.vue`), `components/workflow/ReviewWaiting.vue:5`;
   - `src/main/ipc/plugins/contributions.ts:17, 57`: Der Behälter baut `ReviewInbox` aus Typen des Workflows, die Typen der Inbox enthalten;
   - fallow erlaubt es ausdrücklich: `{ "from": "workflow", "allow": ["agent-inbox", …] }` (`.fallowrc.main.jsonc:106`).
2. Das Modell gehört dem Workflow: `src/shared/workflow/review-thread.ts` (Gespräch, Nachricht, offene Frage, Verweis) mit Valibot-Schemas. Die Inbox bildet ihre `InboxMessage` darauf ab und bietet `review-threads` an. Der Workflow kennt keinen Anbieter.
3. Frage: Was zeigt der Workflow beim Lesen der Prüfung, wenn kein Anbieter läuft (Inbox aus)?
   - (a) wie heute ohne Koordinator: Rückgabe und Abnahme ohne Gespräch, keine Fehlermeldung;
   - (b) ein Wort „Gespräche aus“ (_English_: conversations off) im Bereich der Prüfung.
   Empfehlung: (a). Das ist das Verhalten, das Ticket 18 für den Fall ohne Beitrag festlegt; (b) wäre eine neue Oberfläche und gehört in ein eigenes Ticket.
4. Die Zustellung an `human:local` (`src/main/app/workflow-actors.ts:25-27`) läuft schon über einen Beitrag (Ticket 18). Sie zieht mit 26 auf `message-delivery` um und ist nicht Teil dieses Tickets.

## Abnahmekriterien

- [ ] Kein Modul unter `src/main/workflow/`, `src/shared/workflow/`, `src/renderer/src/components/workflow/` und `src/renderer/src/stores/review-chat.ts` importiert aus `agent-inbox` (Haupt, shared oder Renderer). Prüfweg: Grep nach `agent-inbox` in diesen Pfaden ohne Treffer; ein Lint-Test unter `tests/lint/` hält das fest.
- [ ] Die fallow-Regel für `workflow` erlaubt `agent-inbox` nicht mehr. Prüfweg: Grep in `.fallowrc.main.jsonc`; `npm run quality:change` ohne Befund.
- [ ] `src/shared/workflow/review-thread.ts` erklärt das Modell der Gespräche der Prüfung mit Valibot-Schemas; die Fähigkeit `review-threads` aus 26 nutzt es als Schnittstelle. Prüfweg: Unit-Test `tests/unit/shared/workflow/review-thread.test.ts` mit Fixtures unter `fixtures/workflow/`.
- [ ] Die Inbox bietet `review-threads` an, und Rückgabe, schnelle Abnahme, Notizen und offene Fragen verhalten sich wie vorher. Prüfweg: die Tests unter `tests/unit/main/workflow/` und `tests/unit/shared/workflow/` ohne geänderte Erwartung grün; `node tests/e2e/run.mjs --affected` grün.
- [ ] Mit abgeschalteter Inbox gilt Entscheidung 3, ohne Ausnahme und ohne Neustart. Prüfweg: Unit-Test mit Fake ohne Anbieter in `tests/unit/main/workflow/return-sources.test.ts`.
- [ ] Die Probe „Entfernen“ der Inbox ([22](22-probe-entfernen-automatisiert.md)) braucht keine Ausnahme mehr für Dateien der Inbox, die der Workflow heute importiert (`src/shared/agent-inbox/review-thread.ts`, `questions.ts`, `chat-writes.ts`, `model.ts`): Sie gehören ganz der Inbox, oder ihr Inhalt ist ins Modell des Workflows gezogen. Prüfweg: Befehl `npm run probe:remove -- inbox` grün; Review der Liste der eigenen Dateien.

## Comments
