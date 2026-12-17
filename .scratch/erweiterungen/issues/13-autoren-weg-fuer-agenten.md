# 13: Autoren-Weg: Session-Vorlage „Neue Erweiterung“ und Entwicklermodus

**What to build:** Gibt eine Session-Vorlage „Neue Erweiterung“, die eine Claude-Code-Session mit der API-Doku und einem Gerüst startet, und einen Entwicklermodus mit Neuladen und Ladefehlern als Wörter (Q25).

**Type:** task

**Blocked by:** 11, 12, 17

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), [Architektur](../specs/architektur.md).

## Abnahmekriterien

- [ ] Die Vorlage gibt der Session den MCP-Werkzeugsatz „extensions“ aus 17 und legt das Gerüst aus der Vorlage von 09 unter `.minimap/extensions/<id>/` an und gibt der Session die API-Doku mit; keine Hooks, keine Änderung an der Konfiguration von Claude Code.
- [ ] Im Entwicklermodus lädt eine geänderte Erweiterung ohne Neustart neu; Ladefehler stehen als Wort mit Grund bei der Erweiterung.
- [ ] Eine mit der Vorlage von einem Agenten gebaute Beispiel-Erweiterung läuft (Research A-15).

## Comments

Späte Stufe; vor dem Bau neu triagieren.

2026-12-17 (Orchestrator): Triage durch den Nutzer: im Lauf von implement-feature für PR #49 (Bereich erweiterungen mit architecture/112–115).

2026-12-17 (Orchestrator): Hinweis aus 07: Der Abschnitt „Entwicklung“ erscheint über die Prop `withDeveloper`; Entwicklermodus und Ordnerwahl sind nicht verbunden.

2026-12-17 (Orchestrator): Hinweis aus 10: Neuladen im Entwicklermodus kann `users.load()` nutzen (liest die Liste neu); ein geladenes Bündel bleibt bis `dispose`; Antworten des Protokolls tragen `Cache-Control: no-cache`.

2026-12-17 (Orchestrator): Hinweise aus 11: Nach jedem Bau ändert sich der Hash und es wird neu gefragt (Q36) – für den Entwicklungsordner im Entwicklermodus eine Ausnahme bauen (eigenes Vertrauen ohne Hash oder automatisches Bestätigen für den gewählten Ordner), Eingriff in `withTrust` (src/main/ipc/plugins/user-extensions.ts). `user-extensions.trust` ist nur für `window` freigegeben – MCP-Werkzeuge dürfen es nie erreichen.

2026-12-17 (Orchestrator): Hinweis aus 12: Neuladen über `host.refresh()` (vergleicht Schlüssel und Code, startet den Host bei Änderung neu). Vorlage `packages/extension-api/template` hat noch kein Beispiel für `contract`/`handlers`.

2026-12-17 (Orchestrator): Hinweise aus 16: Vorlage könnte ein `events`-Beispiel mit `api.events.publish` mitbringen; `not-own`/`unknown-event`/`invalid-payload` als „Ladefehler als Wort“ im Entwicklermodus; Senden einer nicht bereiten Erweiterung ist `not-running`.
