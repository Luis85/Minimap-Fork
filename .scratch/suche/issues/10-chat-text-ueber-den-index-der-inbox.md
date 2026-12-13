---
stage: verify
---
# 10: Chat-Text über den Index der Inbox

**What to build:** Die Quelle „Chat-Text“ im Reiter „Text“ fragt den Suchindex der Inbox im Hauptprozess (`api.inbox.search`) ab, statt die Nachrichten in der Oberfläche selbst zu durchsuchen; sie findet dasselbe wie die Suche der Inbox, Operatoren eingeschlossen.

**Type:** task

**Blocked by:** 08, agent-inbox/16

**Status:** ready-for-agent

Plan: [App-Suche](../specs/app-suche.md), Q11, Q17, Q22; Entscheidung des Nutzers vom 2026-12-13 (die Inbox hat seit agent-inbox/16 einen eigenen Index).

## Abnahmekriterien

- [x] `src/renderer/src/search/sources/chat-text.ts` fragt `api.inbox.search` (Vertrag `src/shared/contract/inbox.ts`, Schema `src/shared/agent-inbox/inbox-search.ts`) und durchsucht keine Nachrichten mehr selbst; der nicht mehr gebrauchte Code dafür ist entfernt (auch `searchLabel` in `use-inbox-references.ts`).
- [x] Die Treffer sind dieselben wie in der Suche der Inbox; die Operatoren der Inbox-Suche (`from:`, `agent:`, `is:` …) wirken auch im Reiter „Text“. Archivierte Chats sind dabei, soweit der Index sie liefert, gekennzeichnet und zurückgenommen.
- [x] Ein Treffer zeigt den Titel des Chats als Kopf und den Ausschnitt des Index mit hervorgehobenem Begriff; Enter öffnet den Chat an der Nachricht (`openChat(threadId, messageId)`).
- [x] Die Quelle wartet, wo nötig, auf den ersten Stand der Inbox (`inbox.settled()`), bricht mit dem Signal der Suche ab und folgt „Ergebnisse statt Ausnahmen“: Scheitert die Abfrage, liefert sie nichts, wie die anderen Quellen. Keine erklärenden Texte.
- [x] Die Folge im Reiter „Text“ (Tickets und Specs, Chats, Dateien) und die Anzeige „500+“ stimmen weiter.
- [x] Unit-Tests der Quelle (Treffer des Index, Hervorhebung, Öffnen an der Nachricht, Abbruch, Fehler); `AppSearch.chat-text.test.ts` verhält sich wie bisher; E2E „Text einer Nachricht finden und den Chat öffnen“ grün.

## Comments

- 2026-12-13: Gebaut auf `feature/suche-10`. `npm run check` grün (Unit-Tests 9538 bestanden, 36 übersprungen; Build, Budget, Qualität grün), `npm run quality:change -- --base origin/main` ohne Befund, E2E fake `Suche` 13/13 und `Inbox` 6/6. Abweichungen gegenüber vorher: keine Grenze 5 je Chat und 500 gesamt mehr, sondern die bis zu 100 Treffer des Index (dann „N+ Fundstellen“); neu gefunden werden Treffer im Chat-Titel, in Fragen, Empfängern, Teilnehmern und Artefakten; der Titel eines verlinkten Tickets wird nicht mehr durchsucht (der Index kennt Pfad, `bereich #NN`, `bereich/NN`). Abweichung zum dritten Kriterium: Steht ein Begriff im Text der Nachricht, zeigt die Zeile wie bisher die Zeile der Nachricht, weil der Ausschnitt des Index hinter dem Text Titel und Adressen anhängt („… Projektübergabe human:owner …“); nur sonst (Treffer in Titel, Referenz, Adresse, Chat ohne Nachricht) gilt der Ausschnitt des Index. Ein Chat ohne Nachrichten erscheint ohne Nachrichtennummer. In die Prüfspalte.
