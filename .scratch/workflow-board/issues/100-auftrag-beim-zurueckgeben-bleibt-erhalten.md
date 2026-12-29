# 100: Der Auftrag beim Zurückgeben bleibt erhalten, wenn der Dialog verschwindet

**What to build:** Was der Mensch im Dialog „Zurückgeben“ schrieb, steht beim nächsten Öffnen wieder da, bis das Ticket zurückgegeben ist.

**Type:** bug

**Status:** needs-triage

Bringt ein neuer Commit eine nicht zugeordnete Datei, während „Zurückgeben“ offen ist, zeigt die geführte Prüfung den neuen Punkt, und der Dialog verschwindet samt geschriebenem Auftrag. Dasselbe geschieht nach „Abbrechen“ und beim Wechsel des Tickets. Der Text lag nur im Dialog selbst (`use-ticket-handoff.ts`). Vorgabe des Nutzers: ungespeicherte Arbeit immer schützen.

## Abnahmekriterien

- [ ] Nimmt ein neuer offener Punkt den Dialog weg, steht der Auftrag beim nächsten Öffnen wieder da.
- [ ] Ebenso nach „Abbrechen“ und nach einem Wechsel des Tickets, mit dem selbst gewählten Umfang und „Danach Session starten“.
- [ ] Der Entwurf gilt je Umgebung und Ticket.
- [ ] Er geht erst nach erfolgreichem Zurückgeben, nicht nach einem Fehlschlag, und liegt nie auf der Platte.

## Comments

- 2026-12-29: Umgesetzt in `be6b315161`. Der Entwurf liegt in `stores/return-drafts.ts`, nur im Speicher des Fensters.
  - Örtlich belegt: `ReviewDecisionDialog.draft.test.ts` (3 Fälle) und ein Fall in `ReviewActions.reload.test.ts`, ohne die Behebung alle rot, mit ihr alle grün. Dass nichts auf die Platte kommt, sagt der Code, kein Test.
  - Die Kriterien bleiben bis zum grünen CI-Lauf offen.
  - Bewusst nicht gemerkt: „Prüfchat verknüpfen“. Die Verknüpfung gilt nur für den gezeigten Stand des Chats und ist nach dem Öffnen wieder aus.
  - Schließt das Fenster oder endet die App, ist der Entwurf weg. Beim Verschwinden des Dialogs sagt kein Hinweis, dass der Auftrag erhalten bleibt.
