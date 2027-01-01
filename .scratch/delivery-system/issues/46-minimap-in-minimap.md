# 46: Abnahme: Minimap in Minimap am Handy weiterentwickeln

**What to build:** Der Nutzer entwickelt Minimap einmal vollständig mit Minimap weiter, mit der Main-Factory auf dem Tablet, zwei Cloud-Factories und dem Handy in der Hand.

**Type:** task

**Blocked by:** 27, 28, 37, 40, 41, 42, 44, 45, remote-control/560, workflow-board/101, workflow-board/102

**Status:** needs-triage

Plan: [Vom Konto bis zur laufenden Factory](../specs/work-backlog-factory-reise.md)

**Anforderungen:** A5, A6, A11, A12

Abnahmekriterium des 1. Releases nach dem Auftrag vom 01.01.2027. Hier wird nichts gebaut. Die einzelnen Punkte sind unser Vorschlag und brauchen die Bestätigung des Nutzers.

Der Schwerpunkt dieses Tickets bleibt der Verbund. Die [lokale Gegenprobe](../specs/work-backlog-factory-uebergaben.md#derselbe-csv-auftrag-in-beiden-betriebsarten) aus [44](44-uebergaben-zwischen-factories.md) prüft denselben Ablauf. Die mobilen Bezugstickets folgen [PR 43](https://github.com/Luis85/Minimap-Fork/blob/fe52c16a1bee00bd8a5d07f5892477077e4739f6/.scratch/remote-control/specs/factory-am-handy.md).

**Zu entscheiden:** R4.

## Abnahmekriterien

- [ ] Aus zwei echten Ideen für Minimap werden am Handy zwei priorisierte Aufträge mit verknüpften Draft-PRs.
  - Prüfung: critical · Nutzer · manual
- [ ] Jede der beiden Subfactories übernimmt einen Auftrag und liefert den geprüften PR zur Review.
  - Prüfung: critical · Nutzer · manual
- [ ] Mindestens eine echte Rückfrage kommt am Handy an, und die Antwort dort bringt die Arbeit weiter.
  - Prüfung: critical · Nutzer · manual
- [ ] Beide Pull Requests sind abgenommen und in `main`.
  - Prüfung: critical · Nutzer · manual
- [ ] Auf dem Tablet lief dabei kein Worker. Nach dem Einrichten brauchte der Nutzer weder Terminal noch Kanal-Befehl und hat keinen Auftrag von Hand kopiert.
  - Prüfung: critical · Protokoll des Durchlaufs · manual

## Comments

- 2027-01-01 · Aus dem zweiten Auftrag des Nutzers angelegt.
