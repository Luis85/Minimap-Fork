# 100: Der Auftrag beim Zurückgeben bleibt erhalten, wenn der Dialog verschwindet

**What to build:** Was der Mensch im Dialog „Zurückgeben“ schrieb, steht beim nächsten Öffnen wieder da, bis das Ticket zurückgegeben ist.

**Type:** bug

**Status:** needs-triage

Bringt ein neuer Commit eine nicht zugeordnete Datei, während „Zurückgeben“ offen ist, zeigt die geführte Prüfung den neuen Punkt, und der Dialog verschwindet samt geschriebenem Auftrag. Dasselbe geschieht nach „Abbrechen“ und beim Wechsel des Tickets. Der Text lag nur im Dialog selbst (`use-ticket-handoff.ts`). Vorgabe des Nutzers: ungespeicherte Arbeit immer schützen.

## Abnahmekriterien

- [ ] Nimmt ein neuer offener Punkt den Dialog weg, steht der Auftrag beim nächsten Öffnen wieder da.
- [ ] Ebenso nach „Abbrechen“ und nach einem Wechsel des Tickets, mit dem selbst gewählten Umfang und „Danach Session starten“.
- [ ] Der Entwurf gilt je Umgebung und Ticket.
- [ ] Er geht nach jeder erfolgreichen Entscheidung (Zurückgeben, Abnehmen, Schnellabnahme) und sobald das Ticket die Prüfspalte verlässt, nicht nach einem Fehlschlag, und liegt nie auf der Platte.
- [ ] Nimmt ein neuer offener Punkt den Dialog mit geschriebenem Auftrag weg, sagt die Prüfseite, dass der Auftrag erhalten bleibt.
- [ ] Ein hängender Start der Session sperrt die Knöpfe des Tickets nicht.

## Comments

- 2026-12-29: Umgesetzt in `be6b315161`. Der Entwurf liegt in `stores/return-drafts.ts`, nur im Speicher des Fensters.
  - Örtlich belegt: `ReviewDecisionDialog.draft.test.ts` (3 Fälle) und ein Fall in `ReviewActions.reload.test.ts`, ohne die Behebung alle rot, mit ihr alle grün. Dass nichts auf die Platte kommt, sagt der Code, kein Test.
  - Die Kriterien bleiben bis zum grünen CI-Lauf offen.
  - Bewusst nicht gemerkt: „Prüfchat verknüpfen“. Die Verknüpfung gilt nur für den gezeigten Stand des Chats und ist nach dem Öffnen wieder aus.
  - Schließt das Fenster oder endet die App, ist der Entwurf weg.
- 2026-12-29, Nachträge aus der Prüfung, umgesetzt in `68fec99f35`, je mit einem vorher roten Test:
  - Der Entwurf geht auch nach „Abnehmen“ und nach der Schnellabnahme, selbst wenn sie zurückgenommen wird. Endet ein Zurückgeben unklar, geht er, sobald das Board das Ticket außerhalb der Prüfspalte zeigt.
  - Er geht gleich nach dem Schreiben. Der Start der Session läuft danach weiter, ohne das Ticket zu sperren; eine späte Antwort ändert eine neue Runde nicht.
  - Eine Wahl im Umfang gilt für die gezeigte Fassung der Notiz.
  - Ein geleerter Auftrag zählt beim nächsten Öffnen als nicht geschrieben. Im offenen Dialog bleibt das Feld leer, sonst ließe es sich nicht neu beschreiben.
  - **Ungeprüft:** Windows, die CI, die Hinweise in der laufenden App und ein echter hängender Start.
