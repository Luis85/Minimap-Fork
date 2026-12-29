# 253: Ein Agent schreibt gezielt einer anderen Session

**What to build:** Ein Agent schickt einer bestimmten Session desselben Projekts eine Nachricht, etwa der, in der der Nutzer gerade ist. Dort steht sie erkennbar als Nachricht dieses Agenten, und der Agent dort arbeitet damit weiter.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-056 · Verwandt: 252 (welche Session offen ist), sessions/86 (Post zwischen Sessions, `native.mailCommand`), agents-actors-and-personas/84 (direkte Session zwischen zwei Agenten), agent-inbox/14 (Agenten untereinander), 233 (Ereignis im Verlauf), 244, 251 (wartende Nachrichten), 138 (Wecken)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 27.12.2026: „Ich möchte, dass Agents über das tooling sehen können in welcher Session ich gerade bin und dieser session gezielt Nachrichten schreiben können. Das noch als Ergänzung zu unserer geplanten session-zu-session kommunikation“

**Nutzen:** Ein Ergebnis oder eine Frage landet dort, wo der Nutzer gerade liest. Kopieren zwischen Chats und Absprachen über gemeinsame Dateien entfallen.

## Befund

**Belegt** (nur gelesen):

- Post zwischen nativen Sessions gibt es am Rechner schon (`native-mail.ts`): Der Nutzer erlaubt einem Chat Ziele, dann kann dessen Agent sie anschreiben. Ein Werkzeug des Servers `minimap`, das eine fremde Session anschreibt, gibt es nicht.
- Geplant ist sie in sessions/86 als Operation für jeden Aufrufer. Das Ticket ist freigegeben und wartet auf fünf andere.
- E50 der Zielarchitektur und agents-actors-and-personas/84 sagen: „Kein Agent schreibt in die Session des anderen“; Gespräche zweier Agenten laufen als Faden in der Inbox.

**Zu klären durch die Projektleitung:** Ist das ein Vorgriff auf 86 mit demselben Kern oder eine Ergänzung nach 86? Mein Vorschlag zu E50: Der Agent schreibt nicht selbst in den fremden Verlauf. Minimap stellt seine Nachricht zu, mit Absender, und nur der Agent der Session antwortet dort. Längere Gespräche bleiben Fäden nach 84.

## Abnahmekriterien

- [ ] Ein Agent schickt einer Session seines Projekts eine Nachricht über ihre Kennung. Mit 252 genügt „der Session, in der der Nutzer gerade ist“; ist sie nicht eindeutig, geht nichts ab, und der Agent erfährt den Grund.
  - Prüfung: standard · Integrationstest · Nutzer
- [ ] Vor der ersten Nachricht eines Chats fragt Minimap den Nutzer und zeigt Ziel und Text. Die Erlaubnis gilt für diesen Chat, ist einsehbar und lässt sich zurücknehmen.
  - Prüfung: critical · Unit-Test, Komponententest
- [ ] Im Ziel steht die Nachricht mit Titel des Absenders und Weg dorthin, unverwechselbar mit einer Nachricht des Nutzers, für den Menschen und für das Modell. Sie gilt nie als dessen Zustimmung und beantwortet keine Freigabe.
  - Prüfung: critical · Unit-Test, Komponententest · Nutzer
- [ ] Die Nachricht gibt keine Rechte weiter. Im Ziel gelten dessen eigene Rechte, nie mehr als die des Absenders.
  - Prüfung: critical · Unit-Test
- [ ] Arbeitet das Ziel, wartet die Nachricht bis zum Ende des Laufs. Nachrichten des Nutzers gehen immer vor, sein Entwurf im Eingabefeld bleibt unberührt, und jede Nachricht kommt genau einmal an.
  - Prüfung: critical · Unit-Test
- [ ] Der Absender erfährt, ob sie zugestellt ist, wartet oder abgelehnt wurde. Will er die Antwort, kommt sie in seinen Chat zurück.
  - Prüfung: standard · Integrationstest
- [ ] Zwei Agenten können sich nicht endlos anstoßen: Nach höchstens sechs Zügen ohne Nachricht des Nutzers ist Schluss, und beide Chats nennen den Grund.
  - Prüfung: critical · Unit-Test
- [ ] Andere Projekte, archivierte Sessions und solche in einem fremden Terminal werden mit einem festen Grund abgelehnt, ohne zu verraten, ob es sie gibt. Eine beendete Session wird nicht ohne Zustimmung fortgesetzt.
  - Prüfung: critical · Unit-Test je Fall

## Comments

- 27.12.2026, Feedback: Annahmen: Die Nachricht startet den Agenten im Ziel, sie ist kein bloßer Hinweis an den Nutzer. Gefragt wird einmal je Chat, wie beim Wecken (138) und wie der Nutzer es für fremde Sessions beim Umbenennen wollte. Sechs Züge entsprechen A26.
- 27.12.2026, Projektleitung: angenommen, nach 252. Zur offenen Frage:
  - **Kein Warten auf sessions/86, aber derselbe Kern:** auf der vorhandenen Post (`native-mail.ts`) und ihren Erlaubnissen (`mail-grants.ts`) aufbauen, keine zweite Zustellung. Name und Form der Operation an 86 ausrichten, damit 86 sie übernimmt. Kein eigenes MCP-Werkzeug, der Aufruf geht über `call-operation`.
  - **E50:** Der Vorschlag passt. Der Agent schreibt nie in den fremden Verlauf; Minimap stellt zu, und nur der Agent der Session antwortet dort. Längere Gespräche zweier Agenten bleiben Fäden nach agents-actors-and-personas/84. Weil E50 eine Entscheidung des Nutzers ist, wird sie vor dem Bau in der Zielarchitektur um diesen Satz ergänzt.
  - **Grenze:** Sessions in einem fremden Terminal erreicht das nicht; für sie bleiben die gemeinsamen Dateien.
- 27.12.2026, Projektleitung: **Vom Nutzer entschieden,** Ergänzung zu E50: Minimap darf die Nachricht eines Agenten mit Absender an eine andere Session zustellen; antworten kann dort nur der Agent dieser Session. Der Satz kommt vor dem Bau in die Zielarchitektur (#369, dort schreibt die Cloud-Sitzung).
