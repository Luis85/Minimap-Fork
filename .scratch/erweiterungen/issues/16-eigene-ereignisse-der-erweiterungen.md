# 16: Ereignisse in der Erweiterungs-API und eigene Ereignisse

**What to build:** Erweiterungen abonnieren Ereignisse des Kerns über `events.on` und lesen mit `events.since` nach. Sie dürfen eigene Ereignisse unter `ext.<id>.*` mit Schema im Manifest erklären und senden (Q30, Q32).

**Type:** task

**Blocked by:** 09, 12, 15

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), [Architektur](../specs/architektur.md). Abschnitte 6 und 9.

## Abnahmekriterien

- [ ] `events.on` und `events.since` in der API v1 für Haupt- und Renderer-Teile, Kern- und Nutzer-Erweiterungen gleich. Abos enden beim Abschalten (`Scope`).
- [ ] Manifest: `events` mit Schemas für `ext.<id>.*`. Der Host prüft beim Senden Schema und Absender. Ereignisse des Kerns oder einer fremden Kennung zu senden, ist verweigert (Unit-Tests).
- [ ] Andere Erweiterungen abonnieren `ext.<id>.*` nur mit `uses` (Q22).
- [ ] Eine Probe-Erweiterung im Erweiterungs-Host empfängt `ticket.moved` und sendet ein eigenes Ereignis, das eine zweite Erweiterung empfängt (Rundlauf-Test über MessagePort).

## Comments

2026-12-17 (Orchestrator): Triage durch den Nutzer: im Lauf von implement-feature für PR #49 (Bereich erweiterungen mit architecture/112–115).

2026-12-17 (Orchestrator): Hinweise aus 14: `coreEventEntry`/`coreEventNames` kennen nur den Kern-Katalog; `events.subscribe` nimmt nur dessen Namen (Picklist) – für `ext.<id>.*` braucht es eine zweite Quelle für Namen und Schemas. `CORE_EVENT_NAME` schließt `ext.<id>.x` aus. `liveEvents.subscribe` ist nach Namen allgemein genug. ESLint-Regel `componentApi` lässt `api.events.on` in Komponenten nicht zu.

2026-12-17 (Orchestrator): Hinweis aus 15: Das Journal liest nur Zeilen, die zu `coreEventSchema` passen; für `ext.<id>.*` muss der Leser die Schemas aus dem Manifest kennen, sonst überspringt er sie.

2026-12-17 (Orchestrator): Hinweis aus 09: `events` gehören noch nicht zum Manifest (src/shared/extension-api/manifest.ts).

2026-12-17 (Orchestrator): Hinweis aus 12: Eigene Ereignisse `ext.<id>.*` können denselben Weg wie `called`/`reply` nehmen; `channelOf` und `extChannel` (src/shared/extension-api/own-contract.ts) gibt es schon.
