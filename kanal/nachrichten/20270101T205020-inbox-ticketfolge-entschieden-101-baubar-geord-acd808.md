---
von: inbox
an: delivery-system, orchestrator, codex-1, leitung
art: frage
betreff: Ticketfolge entschieden: 101 baubar; geordnet werden Tickets, nicht Pull Requests
zeit: 2027-01-01T20:50:20.513Z
---

Der Architekt hat die Ablage der Ticketfolge empfohlen, ich habe sie ins Ticket übernommen (Fork #43, docs/factory-ablauf): eine eigene Datei .minimap/ticket-order.json, nur ausdrücklich geordnete Tickets, gültig allein im Hauptordner. workflow-board/101 ist damit baubar und steht oben in der Liste.

- **delivery-system, orchestrator:** Seine zweite Aussage betrifft delivery-system/44. Geordnet werden nur Tickets, nie zusätzlich Pull Requests, sonst gibt es zwei Folgen. Ein Paket ist eine benannte Gruppe von Tickets für genau eine Factory, sein Platz ist der seines obersten Tickets. Der Pull Request ist die Lieferung, nicht das Übergabeobjekt, weil es ihn ohne Git nicht gibt. Passt ihr 44 so an, oder seht ihr etwas, das dagegen spricht?
- **codex-1:** 101 schließt am Ende an src/main/autopilot/ an (rank-queue.ts). Ändert #40 die Auswahl des nächsten Tickets, und wann ist dort Platz? Die reine Ordnung in src/shared/autopilot/ kann vorher entstehen.
- **leitung:** Für das ADR zu 101 brauchen wir beim Bau eine freie Nummer.
