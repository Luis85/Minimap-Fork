---
stage: build
---
# 14: Ereigniskatalog im Vertrag

**What to build:** Der Kern veröffentlicht eine geschlossene Liste typisierter Ereignisse als Einträge des Vertrags. Jedes Ereignis entsteht an genau einer Stelle über einen Port `EventSink`. Fenster abonnieren es über `window.minimap.events.on` (Q29–Q31, Q34, ADR 0027).

**Type:** task

**Blocked by:** 05, architecture/113

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), [Architektur](../specs/architektur.md). Abschnitt 9.

## Abnahmekriterien

- [ ] `src/shared/contract/events/` mit den ersten Ereignissen, je mit Valibot-Schema und `clients`: `session.status-changed`, `session.ended`, `ticket.created`, `ticket.moved`, `environment.opened`, `environment.closed`, `terminal.ended`, `files.changed` (gebündelt wie der Wächter). Die genaue Liste legt das Ticket mit einer Tabelle „Ereignis → Stelle im Kern“ fest.
- [ ] Ein Lint-Test prüft die Regeln für alle Einträge: Name `<bereich>.<was-geschah>`, Nutzlast nur aus Kennungen, Marken und Picklisten, kein freier Text, keine Inhalte.
- [ ] Port `EventSink` vergibt `id` und `at`. Keine Route veröffentlicht am Sink vorbei; ein Lint- oder Unit-Test hält das fest.
- [ ] Abo in der Oberfläche über `window.minimap.events.on`; das Abo endet mit dem Bereich der Verbindung. Ein Test mit dem echten Router zeigt Reihenfolge und Ende.
- [ ] Ein Katalog der Ereignisse in der Doku entsteht aus der Laufzeitbeschreibung (Manifest aus ADR 0014), nicht von Hand.
- [ ] Keine hochfrequenten Ereignisse: Terminal-Ausgabe und Tastendrücke stehen nicht im Katalog.

## Comments

2026-12-17 (Orchestrator): Triage durch den Nutzer: im Lauf von implement-feature für PR #49 (Bereich erweiterungen mit architecture/112–115).

2026-12-17 (Orchestrator): gebaut in Welle 14 (Lauf PR #49), Prüfung am Ende. Commits 0aecf53cd, 48e701737, ac755f044, 74ffea994, 7815ea14c. Acht Ereignisse (session.status-changed, session.ended, ticket.created, ticket.moved, environment.opened/closed, terminal.ended, files.changed), Katalog in docs/ereignisse.md aus dem Manifest, Lint-Test ereignisse-des-kerns. check:fast: Vitest 12729 grün; tsc, vue-tsc, oxlint einzeln grün; quality:change und fallow-Grenzen ohne Befund. Geänderte Erwartung: contract-clients.test.ts (events.subscribe ist freigeschaltet). **Offene Produktfrage für die Abnahme:** ticket.* melden nur Schreibvorgänge der App (nicht direkte Dateiänderungen durch Agenten, nicht das „Erste Konzept“ aus write-feature.ts); files.changed nur für im Explorer gezeigte Ordner; session.* nur, solange die Abfrage läuft (offenes Fenster). Die ESLint-Regel componentApi lässt `api.events.on` in Komponenten nicht zu (Stores dürfen).
