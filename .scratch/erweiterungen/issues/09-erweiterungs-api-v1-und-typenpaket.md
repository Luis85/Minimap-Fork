---
stage: build
---
# 09: Erweiterungs-API v1, Manifest und Typenpaket

**What to build:** Legt die API v1 für Haupt- und Renderer-Teile fest (Q21) mit den Sicherheitsgurten (Q6), das Schema von `extension.json` (Q15) und das Typenpaket `@minimap/extension-api` mit einer Vorlage für Autoren.

**Type:** task

**Blocked by:** 05, 15

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), [Architektur](../specs/architektur.md).

## Abnahmekriterien

- [ ] API v1: `files` (`read`, `update` nur mit `expect`, `follow`, `poll`), `sessions` (`list`, `status`, `start` mit Vorlage), `tickets` (lesen, `writeTicket`), `commands`, `settings`, `data` (`loadData`/`saveData`), `logger`, `environment`, `events` (`on`, `since`, aus 14 und 15); Ergebnisse mit `reason` aus geschlossener Menge.
- [ ] Gurte mit Unit-Tests: `update` ohne `expect` verweigert; Schreiben unter `.claude/`, in `.mcp.json` und `CLAUDE.md` verweigert; kein Terminal-Schreiben, keine Benachrichtigung, kein Ton in der API.
- [ ] Valibot-Schema für `extension.json` (id, Name, Version, `minAppVersion`, `renderer`, `main`, Beiträge, `provides`/`uses`, Einstellungen, Texte); Fixtures gültiger und ungültiger Manifeste unter `fixtures/erweiterungen/`.
- [ ] Typenpaket und Vorlage bauen eine Beispiel-Erweiterung zu ESM-Bündeln; Doku der API sagt ausdrücklich, dass die Gurte kein Sicherheitsrand sind.
- [ ] `docs/breaking-changes.md` führt die API ab hier.

## Comments

Die Sperrliste für Claude-Code-Dateien vorher aus der Doku von Claude Code ergänzen (Research FU-02).

2026-12-17 (Orchestrator): Aus Ticket 03 übernommen: Q17 „Code startet beim ersten Gebrauch“ ist im Host nur für Seiten (lazy) erfüllt; die Fabriken der Renderer-Befehle laufen beim Setup der Umgebung. Die API v1 löst das mit einem Kontextobjekt statt Composables im Setup, sodass Befehle und Haupt-Teile erst beim ersten Aufruf starten.

2026-12-17 (Orchestrator): Aus Ticket 07 übernommen: Einstellungen je Ordner (Q18, `.minimap/`) – die API v1 legt fest, wie eine Erweiterung eine Einstellung als „je Ordner“ erklärt (z. B. `scope: 'folder'` am Schema), in welcher Datei sie steht (Vorschlag `.minimap/extensions/<id>.json` bzw. ein Abschnitt der vorhandenen Ordner-Einstellungen) und dass nur der Kern schreibt. Die Liste in 07 zeigt heute nur app-weite Einstellungen (`core-entries.ts`, `settingChange`).

2026-12-17 (Orchestrator): Hinweise aus 15: `api.events.since(cursor)` und `eventsApi` (src/shared/contract/events/subscribe.ts, mit Quittung) lassen sich übernehmen; für alle Arten freigeschaltet sind `events.subscribe`, `events.ack`, `events.since`. Nach `slow-consumer` muss der Host neu verbinden und mit der letzten id nachlesen – `connectToCore` reagiert auf `closed` noch nicht.

2026-12-17 (Orchestrator): gebaut in Welle 16 (Lauf PR #49), Prüfung am Ende. Commits 81992bcee, 2ae5d6cb1, b34936629, ad6c7e0c4, 236b60553, 71ca29a4b, 21ade66eb, 174de7ed5, 06562627c. API v1 (`src/shared/extension-api/`, Vertrag `extension-api.*` für window und extension-host), Gurte mit Sperrliste, Manifest mit Fixtures, Typenpaket `packages/extension-api` mit Vorlage, `lazyExtension` (Q17), Einstellungen je Ordner unter `.minimap/extension-settings/<id>.json` (Q18), `catchUp`. Referenz docs/erweiterungs-api.md. check:fast: Vitest 16019 grün, 2 Zeitüberschreitungen unter Last (NativeHandoff, einzeln 45/45); tsc, vue-tsc, oxlint einzeln grün; quality:change und fallow-Grenzen ohne neuen Befund. Abweichungen: Kern-Erweiterungen bleiben auf `parts`/Fabriken (`@unstable`); `index.d.ts` importiert relativ aus src (vor npm bündeln); `sessions.start` öffnet den Dialog „Neue Session“ mit Vorlage statt direkt zu starten (nie zwei Prozesse in eine Session); Neuverbinden nach slow-consumer gehört zu 12.
