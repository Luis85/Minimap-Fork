# 84: Direkte Session zwischen zwei Agenten als Faden in der Inbox

**What to build:** Zwei Agenten sprechen über einen Faden in der Inbox mit Wechsel der Züge; jeder schreibt nur in seine eigene Session.

**Type:** task

**Blocked by:** 83, agent-inbox/68

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 8 · Entscheidungen 30, 50

**Anforderungen:** A19, A26

## Abnahmekriterien

- [ ] Ein Faden hat höchstens sechs Züge (A26); danach geht das Ergebnis an den, der gefragt hat.
  - Prüfung: standard · Test mit sieben Zügen · manual
- [ ] Kein Agent schreibt in die Session des anderen: Minimap stellt jeden Zug mit Absender zu, und antworten kann dort nur der Agent dieser Session (E50).
  - Prüfung: critical · Test: Schreiber und Absender je Zug geprüft, der Absender kommt vom Aufrufer · manual
- [ ] Alles, was über eine Nachricht und ihre Antwort (sessions/86) hinausgeht, ist ein Faden; die Grenze der Züge lässt sich mit einzelnen Nachrichten nicht umgehen.
  - Prüfung: critical · Test: eine weitere Nachricht zwischen denselben zwei Sessions nach einer Antwort zählt als Zug eines Fadens · manual
- [ ] Der Faden ist im Fenster lesbar wie jede Nachricht der Inbox.
  - Prüfung: review · Komponententest · manual

## Comments

- 27.12.2026 · Kriterien nach der Ergänzung von E50 nachgezogen, vom Nutzer bestätigt (im Chat der Leitung).
