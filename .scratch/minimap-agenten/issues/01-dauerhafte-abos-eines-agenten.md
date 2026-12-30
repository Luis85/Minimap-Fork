# 01: Dauerhafte Abos eines Minimap-Agenten

**What to build:** Ein Minimap-Agent nennt in seinem Profil Ereignisse, bei denen er einen neuen Turn beginnt, etwa „Ticket in der Prüfspalte“.

**Type:** task

**Blocked by:** agents-actors-and-personas/77, agents-actors-and-personas/78

**Status:** needs-info — Verhältnis zum Watcher und Ergänzung von E39 klären (Plan, „Offen“)

Plan: [Nachrichten zwischen Sessions und Wecken](../../agent-inbox/specs/session-nachrichten.md)

**Anforderungen:** A2

Vorarbeit: [remote-control/138](../../remote-control/issues/138-agent-abonniert-ereignisse.md) weckt den eigenen Chat; Katalog, Filter und Grenzen kommen von dort, kein zweiter Weg daneben. Schnitt im [Epic-Plan](../specs/epic-plan.md): C5, Selbstständig arbeiten.

## Abnahmekriterien

- [ ] Ein Abo im Profil nennt Ereignis, Filter und Auftrag, mit demselben Katalog und denselben Filtern wie `chat.subscribe`. Ein ungültiges Abo nennt seinen Grund, und der Agent lässt sich damit nicht aktivieren.
  - Prüfung: critical · Unit-Test
- [ ] Ohne Aktivierung der Revision wirkt kein Abo. Der Dialog zeigt vor dem Aktivieren jedes Abo; eine geänderte Revision fragt erneut.
  - Prüfung: critical · Unit-Test
- [ ] Ein Treffer beginnt einen Turn im Chat des Agenten, auch wenn sein Autopilot aus ist. Läuft schon einer, wartet der Treffer, und mehrere ergeben einen Turn.
  - Prüfung: critical · Unit-Test
- [ ] Was der Agent selbst auslöst, weckt ihn nicht. Zwei Agenten, die sich gegenseitig auslösen, hält eine Grenze an, und der Grund steht beim Agenten.
  - Prüfung: critical · Unit-Test mit zwei Agenten
- [ ] Nach einem Neustart liest der Agent ab seinem letzten Ereignis nach. Kennt das Journal die Stelle nicht mehr, prüft er den Stand einmal und spielt nichts nach.
  - Prüfung: critical · Unit-Test
- [ ] Der Mensch sieht je Turn, welches Ereignis ihn auslöste, und kann jedes Abo einzeln anhalten.
  - Prüfung: review · in der laufenden App

## Comments
