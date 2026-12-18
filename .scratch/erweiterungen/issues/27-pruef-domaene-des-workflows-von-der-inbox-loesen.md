---
stage: backlog
---
# 27: Prüf-Domäne des Workflows von der Inbox lösen

**What to build:** Der Workflow bekommt ein eigenes Modell für die Gespräche der Prüfung eines Tickets (Rückgabe, Abnahme, Notizen, offene Fragen) und liest sie über die neue Fähigkeit `review-threads`, nicht über Typen und Funktionen der Inbox. Dieses Ticket baut Modell und Fähigkeit auf dem Mechanismus aus [26](26-faehigkeiten-statt-einzel-haken.md); `reviewInbox` fällt hier weg. Das Board ist fester Kern, die Inbox eine abschaltbare Erweiterung (Q11); heute hängt der Kern an ihr. Abgespalten aus dem Review der Erweiterungs-Architektur vom 18. Dezember 2026 (Befund 5).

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
   - `src/main/ipc/plugins/contributions.ts:17, 50, 57, 145`: `reviewInbox` im Behälter, gebaut aus Typen des Workflows, die Typen der Inbox enthalten;
   - fallow erlaubt es ausdrücklich: `{ "from": "workflow", "allow": ["agent-inbox", …] }` (`.fallowrc.main.jsonc:106`).
   Die Agenten-Vorgaben (`profile-presets` in `NewAgentOptions.vue:3`, `DefaultAgentChoice.vue:2`, `use-native-team.ts:11`) sind Auswahl von Agenten, keine Prüfung; sie löst 26 über `agent-directory`.
2. Das Modell gehört dem Workflow: `src/shared/workflow/review-thread.ts` (Gespräch, Nachricht, offene Frage, Verweis) mit Valibot-Schemas. Die Fähigkeit `review-threads` (Haupt und Renderer) entsteht hier in `src/shared/capabilities/` mit diesem Modell als Schnittstelle. Die Inbox bildet ihre `InboxMessage` darauf ab und bietet sie an. Der Workflow kennt keinen Anbieter.
3. Frage: Was zeigt der Workflow beim Lesen der Prüfung, wenn kein Anbieter läuft (Inbox aus)?
   - (a) wie heute ohne Koordinator: Rückgabe und Abnahme ohne Gespräch, keine Fehlermeldung;
   - (b) ein Wort „Gespräche aus“ (_English_: conversations off) im Bereich der Prüfung.
   Empfehlung: (a). Das ist das Verhalten, das Ticket 18 für den Fall ohne Beitrag festlegt; (b) wäre eine neue Oberfläche und gehört in ein eigenes Ticket.
4. Die Zustellung an `human:local` (`src/main/app/workflow-actors.ts:25-27`) zieht in 26 auf `message-delivery` um und ist nicht Teil dieses Tickets.

## Abnahmekriterien

- [ ] Kein Modul unter `src/main/workflow/`, `src/shared/workflow/`, `src/renderer/src/components/workflow/` und `src/renderer/src/stores/review-chat.ts` importiert aus `agent-inbox` (Haupt, shared oder Renderer). Prüfweg: Grep nach `agent-inbox` in diesen Pfaden ohne Treffer; ein Lint-Test unter `tests/lint/` hält das fest.
- [ ] Die fallow-Regel für `workflow` erlaubt `agent-inbox` nicht mehr. Prüfweg: Grep nach `"from": "workflow"` in `.fallowrc.main.jsonc` zeigt kein `agent-inbox`; `npm run quality:change` ohne Befund.
- [ ] `src/shared/workflow/review-thread.ts` erklärt das Modell der Gespräche der Prüfung mit Valibot-Schemas, und `src/shared/capabilities/review-threads.ts` erklärt die Fähigkeit damit als Schnittstelle. Prüfweg: Unit-Test `tests/unit/shared/workflow/review-thread.test.ts` mit Fixtures unter `fixtures/workflow/`; der Katalog-Test aus 26 kennt `review-threads`.
- [ ] `MainContributions` hat kein `reviewInbox` mehr; der Workflow fragt `capabilities.get('review-threads')`. Prüfweg: Grep nach `reviewInbox` in `src/` ohne Treffer.
- [ ] Die Inbox bietet `review-threads` an, und Rückgabe, schnelle Abnahme, Notizen und offene Fragen verhalten sich wie vorher. Prüfweg: die Tests unter `tests/unit/main/workflow/` und `tests/unit/shared/workflow/` grün, ohne geänderte `expect`-Zeile (`git diff -G expect` auf diese Ordner leer); `node tests/e2e/run.mjs --affected` grün.
- [ ] Mit abgeschalteter Inbox gilt Entscheidung 3, ohne Ausnahme und ohne Neustart. Prüfweg: Unit-Test mit Fake ohne Anbieter in `tests/unit/main/workflow/return-sources.test.ts`.
- [ ] Die Probe „Entfernen“ der Inbox ([22](22-probe-entfernen-automatisiert.md)) braucht keine Ausnahme mehr für Dateien der Inbox, die der Workflow heute importiert. Prüfweg: Grep nach `agent-inbox/review-thread`, `agent-inbox/questions`, `agent-inbox/chat-writes` und `agent-inbox/model` unter den Ausnahmen in `scripts/quality/plugin-removal.json` ohne Treffer; `npm run probe:remove -- inbox` grün.

## Comments
