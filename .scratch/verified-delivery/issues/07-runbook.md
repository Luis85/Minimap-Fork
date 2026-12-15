# 07: Runbook für die Auslieferung eines Tickets

**What to build:** Auf der Prüfseite zeigt „Runbook“ die Schritte bis zur Auslieferung eines Tickets (Q27). Entwurf im [Clickdummy](../prototype/prueffluss/clickdummy.html#ticket=aenderungen-pruefen/03&runbook).

**Type:** task

**Blocked by:** 04

**Status:** needs-triage

## Abnahmekriterien

- [ ] Der Reiter „Runbook“ gehört zum geöffneten Ticket. Die Übersicht zeigt die Reihenfolge, die Anzahl erledigter und verbleibender Schritte und den Stand jedes Schritts als Wort.
- [ ] Pull Request, Befehl, Deployment und manueller Schritt sind unterscheidbar. Je nach Art sind Referenz, Umgebung, Befehl und Details sichtbar.
- [ ] Die Auswahl zeigt den vollständigen Schritt auch bei schmalen Fenstern. Tastatur und Screenreader erreichen alle Schritte.
- [ ] Schritte sind durchsuchbar. Die Ansicht kann erledigte Schritte ausblenden. Ein leeres Runbook und eine Suche ohne Treffer haben unterschiedliche leere Zustände.
- [ ] Ein Schritt lässt sich hinzufügen, bearbeiten und im Status ändern. Der Fortschritt wird danach aktualisiert. Der Status des Tickets bleibt davon unabhängig.
- [ ] „Befehl kopieren“ kopiert den Befehl. Die Ansicht führt keinen Befehl aus, löst kein Deployment aus und ändert keinen Pull Request.
- [ ] UI-Texte kommen aus dem deutschen und englischen Katalog. Tests decken Fortschritt, Auswahl, Filter und die Trennung nach Ticket ab.
- [ ] Die Kopfzeile und der Hinzufügen-Button stehen an derselben Stelle wie bei den Prüfnotizen. Die Auswahl bleibt beim Wechsel zwischen Reitern erhalten (Q71).

## Comments

- 2026-12-14, Entwurf. Vor dem Bau klären, wo Schritte gespeichert werden, welche Zustände aus externen Quellen kommen und wie das Runbook nach der Abnahme erreichbar bleibt. Die Beispieldaten im Clickdummy bleiben im Tab.
