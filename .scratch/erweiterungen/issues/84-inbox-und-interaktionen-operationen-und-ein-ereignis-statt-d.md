# 84: Inbox und Interaktionen: Operationen und ein Ereignis statt des Behälters `contributions`

**What to build:** Inbox und Interaktionen hängen heute über den Behälter `contributions` in beide Richtungen aneinander. Daraus werden Operationen und ein Ereignis des jeweiligen Eigentümers (E139); der Server `/mcp/inbox` geht in Operationen der Inbox im Server `minimap` auf.

**Type:** task

**Blocked by:** agenten-zugriff/48, agenten-zugriff/42, agenten-zugriff/41, agent-inbox/62, agent-inbox/63, 77, agent-inbox/64, mcp-server/15

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 137, 139

**Anforderungen:** A10

Einträge, die dieses Ticket entfernt (5 von 122 in `tests/lint/core-glieder-erlaubt.ts`): `inbox`: `contributions`, `ports.inboxHttpServer`, `mcpEndpoint`, `settings`; `interactions`: `contributions`. Ziel je Eintrag: [Tabelle der Einordnung](../../architecture/research/einordnung/e-host-dienste.md). Der Behälter liegt in `src/main/ipc/plugins/contributions.ts`. Die Tabelle nennt nicht, was aus dem Schalter `mcpServerInbox` wird, wenn es den eigenen Server nicht mehr gibt.

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/k-pruefung-host-dienste.md), Befunde 1 bis 14. Die Kriterien folgen dem überarbeiteten Entwurf; gebaut wird erst nach der zweiten Prüfung.

## Abnahmekriterien

- [ ] Eine Frage über die Inbox an einen Agenten übergeben ist eine Operation der Inbox (Empfänger lesen, zustellen); die Entscheidung einer Interaktionsseite ist eine lesende Operation der Interaktionen.
  - Prüfung: critical · Test je Operation mit einem Aufrufer der Art `plugin` · manual
- [ ] Das Warten einer Session auf eine Entscheidung ist ein Ereignis der Interaktionen, das die Inbox abonniert. Ist eine der beiden Erweiterungen aus, läuft die andere weiter.
  - Prüfung: standard · Test mit dem Schalter jeder der beiden Erweiterungen · manual
- [ ] Das Wecken einer Session frischt ihr Token in der Operation zum Fortsetzen auf; `interactionSessions.wake` entfällt.
  - Prüfung: standard · Test: Session wecken, Token gültig · manual
- [ ] Die Werkzeuge der Inbox sind Operationen im Server `minimap`. Die Erweiterung baut keinen eigenen Server, hängt nichts am Endpunkt ein und liest den Schalter `mcpServerInbox` nicht mehr selbst.
  - Prüfung: critical · Test: Aufruf über MCP gegen den Katalog; kein `mount` im Zusammenbau · manual
- [ ] Die 5 Einträge aus dem Hinweis stehen nicht mehr in `tests/lint/core-glieder-erlaubt.ts`; kein neuer kommt dazu.
  - Prüfung: standard · Regeltest `tests/lint/core-glieder.test.ts` läuft mit der kürzeren Liste · manual
- [ ] Die Probe „Entfernen“ läuft für `inbox`, `interactions`.
  - Prüfung: standard · `npm run probe:remove -- <id>` je Erweiterung · manual
- [ ] Das Verhalten im Fenster ist unverändert.
  - Prüfung: standard · `node tests/e2e/run.mjs --affected` · manual

## Comments
