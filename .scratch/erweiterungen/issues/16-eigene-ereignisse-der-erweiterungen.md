---
stage: build
---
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

2026-12-17 (Orchestrator): gebaut in Welle 20 (Lauf PR #49), Prüfung am Ende. Commits 44e057023, d4fd77763, 04f69b1f0, e1af22d05. Manifest `events` (Nutzlast nur `id`/`choice`, kein freier Text, Q31), Senden nur über den Kern (`extension-events.publish`, Prüfung not-own/not-running/unknown-event/invalid-payload, `publishOwn` vergibt id/at), ein Kanal `events.extension`, `uses` in der API der Erweiterung geprüft, alte Zeilen abgeschalteter Erweiterungen überspringt `events.since` ohne expired; `readJournal` (CLI) liest sie roh. check:fast: Vitest 6165 grün; Typen grün, oxlint (nach no-control-regex-Fix) und vue-tsc einzeln grün; quality:change und fallow-Grenzen ohne Befund. Kriterium 1 nur teilweise: Kern-Erweiterungen haben im Haupt-Teil noch keine API v1 (bekannt aus 09). Kriterium 3 in der API statt im Kern (eine Host-Verbindung für mehrere Erweiterungen).
