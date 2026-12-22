# 51: Der Anspruch eines externen Agenten läuft während der Arbeit ab

**What to build:** Ein externer Agent, der ohne `lease_ms` länger als 60 Sekunden arbeitet, bekommt sein `completed` abgelehnt, und der Auftrag wird unklar. Weder das Werkzeug noch der Skill nennt die Frist.

**Type:** bug

**Status:** ready-for-agent

## Was passiert

Ein externer Agent, der ohne `lease_ms` länger als 60 Sekunden arbeitet, bekommt sein `completed` abgelehnt, und der Auftrag wird unklar. Weder das Werkzeug noch der Skill nennt die Frist.

## Abnahmekriterien

- [ ] `started` und die neue Phase `working` verlängern den Anspruch auf `lease_ms` ab jetzt, ohne Angabe 15 Minuten, und verkürzen ihn nie.
- [ ] Ein eigener Turn bleibt durch Turn- und Kettengrenze beschränkt.
- [ ] Ohne Lebenszeichen wird begonnene Arbeit nach Ablauf weiterhin unklar.
- [ ] Werkzeugtext, Skill und [Anleitung](../../../docs/agents/agent-inbox-v2-mcp.md) nennen Frist, Verlängerung und Folge.
- [ ] Tests stellen den Fehler nach und bestehen nach der Behebung.

## Comments

- 2026-12-22 · Aus der Review der Inbox und dem Abgleich mit [Landline](https://github.com/darkshadoww/landline) (nur dessen Dokumentation ausgewertet, nicht der Code).
