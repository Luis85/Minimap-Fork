---
stage: build
---
# 17: MCP-Werkzeugsatz „extensions“ für Agenten

**What to build:** Ein MCP-Server über stdio gibt Agenten Werkzeuge, um eine Erweiterung anzulegen, zu prüfen, zu bauen und neu zu laden: `scaffold_extension`, `validate_manifest`, `build_extension`, `reload_extension`, `extension_status`, `describe_api` und `list_events` (Q35, Q36).

**Type:** task

**Blocked by:** 09, 10, 11, 14

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), [Architektur](../specs/architektur.md). Abschnitt 10.

## Abnahmekriterien

- [ ] Server unter `src/main/adapters/extension-tools/`, gestartet über `--mcp-config` wie der Server „studio“. Keine Hooks, kein Eintrag in `.mcp.json`, keine Änderung an der Konfiguration von Claude Code; die Datei für `--mcp-config` liegt unter den Nutzerdaten.
- [ ] Freigegeben nur für Sessions aus der Vorlage „Neue Erweiterung“ oder nach Freigabe des Nutzers für eine Session. Ein Test zeigt: Andere Sessions bekommen den Server nicht.
- [ ] Jedes Werkzeug hat ein Eingabe-Schema und liefert einen Wert oder einen `reason` aus geschlossener Menge. `describe_api` und `list_events` kommen aus der Laufzeitbeschreibung des Vertrags.
- [ ] Schreibziel nur der Ordner der einen Erweiterung, geprüft nach dem Auflösen von Links. Pfade außerhalb, `.claude/`, `.mcp.json` und `CLAUDE.md` sind verweigert (Unit-Tests mit Links und `..`).
- [ ] `reload_extension` und `extension_status` wirken nur im Entwicklungsordner und gehen über das Gateway an den Kern. Ohne laufende App liefern sie `reason: 'app-not-running'`.
- [ ] Ein Agent baut mit den Werkzeugen eine Beispiel-Erweiterung, die ein Ereignis abonniert. Eine E2E-Journey oder ein Rundlauf-Test mit dem echten Server belegt das.

## Comments

2026-12-17 (Orchestrator): Triage durch den Nutzer: im Lauf von implement-feature für PR #49 (Bereich erweiterungen mit architecture/112–115).

2026-12-17 (Orchestrator): Hinweis aus 14: `tests/support/event-catalog.ts` zeigt, wie man aus `contractManifest()` je Ereignis Name, Satz, Felder und Arten liest; für `list_events` gehört das nach src.

2026-12-17 (Orchestrator): Hinweis aus 15: Antwort von `events.since` hat das Schema `sinceOutput` (src/shared/contract/events/since.ts); Lesen ohne App über `readJournal(folder)` (src/main/adapters/event-journal/read.ts), Format in docs/ereignisse.md#journal-und-cursor.

2026-12-17 (Orchestrator): Hinweis aus 09: `validate_manifest` kann die `issues` von `readManifest` (Punktpfade) direkt nutzen; Vorlage unter packages/extension-api/template/ für `scaffold_extension`.

2026-12-17 (Orchestrator): Hinweis aus 12: `extension_status` über `host.failures()` (id → `crashed`/`load-failed`) zusammen mit `user-extensions.list`; `reload_extension` über `host.refresh()`.

2026-12-17 (Orchestrator): Hinweise aus 16: `list_events` = `coreEvents` plus `manifest.events` der laufenden Erweiterungen (Logik in src/main/ipc/routes/extension-events.ts, `UserExtensions.readyManifests`). `ownEventPayloadOf` und `readManifest` liefern Fehlerstellen `events.<name>.title`, `events.<name>.payload.<feld>` für `validate_manifest`. Titel eines Ereignisses ist ein Schlüssel des eigenen Katalogs.

2026-12-17 (Orchestrator): gebaut in Welle 21 (Lauf PR #49), Prüfung am Ende. Commits 5047211a7, 1015a2982, 3a974adb9, 81d2a0bb5, da1aa25d7, 63cecdd0b. MCP-Server „extensions“ (src/main/adapters/extension-tools/) mit scaffold_extension, validate_manifest, build_extension, reload_extension, extension_status, describe_api, list_events; kein Werkzeug nimmt einen Pfad; Ordnergrenze nach realpath, Sperrliste der Gurte; Gateway im Kern (Grant je Erweiterung mit Token je App-Lauf, setzt nie Vertrauen, Q36); Start nur für Sessions mit `NewSessionRequest.extension` über `--mcp-config --strict-mcp-config`. check:fast: Vitest 16249 grün; Typen grün, oxlint und vue-tsc einzeln grün; quality:change und fallow-Grenzen ohne neuen Befund. In der echten App antworten reload/status bis 13 mit `not-development-folder` (`developmentFolder: () => undefined`). Rot gefunden, nicht aus 17: Lint-Tests `ergebnisformen` (SaveResult in extension-trust.ts, aus 11) und `pfade-im-buendel` (HOST_BUNDLE in host-parts.ts, aus 12) – an 13 übergeben.
