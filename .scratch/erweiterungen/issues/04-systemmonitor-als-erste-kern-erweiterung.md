# 04: Systemmonitor als erste Kern-Erweiterung

**What to build:** Registriert den Systemmonitor als erste Kern-Erweiterung mit eigenen Registrierungsdateien (Vertrag, Route, Seite, Befehl, Einstellungen, Texte); seine Dateien bleiben, wo sie sind. Er ist die Probe ohne Querbezüge: Der Spike ([02](02-spike-registries-aus-einer-liste.md)) zeigte, dass sich sein Eintrag ohne fremde Datei unter `src/` entfernen lässt. Die Inbox kommt später ([08](08-canvas-und-worktrees-als-kern-erweiterungen.md)).

**Type:** task

**Blocked by:** 03

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), [Architektur](../specs/architektur.md), [Spike 02](../research/spike-02.md).

## Abnahmekriterien

- [ ] Bereich `monitor`, Route, Seite `monitor`, Befehl `system-monitor` mit Kürzel, Einstellungen und Texte kommen aus seinem Eintrag in den drei Listen und verhalten sich wie vorher (bestehende Unit- und E2E-Tests grün; `monitor.test.ts`, `menu-template.test.ts`, `key-overview.test.ts` unverändert).
- [ ] Kanal-, Befehls- und Einstellungsnamen bleiben (`monitor.*`, `system-monitor`).
- [ ] Der Befehl behält seinen Platz im App-Menü und in der Übersicht der Kürzel (`before` für beide; nicht als erste Zeile von „Allgemein“).
- [ ] Die Seite wird gleich geladen (Fokus auf die Überschrift) und nutzt `hidden`; sie öffnet über das allgemeine `openPage` statt eines eigenen `systemMonitor` in `use-sidebar-actions.ts`. Der Menütext liegt im eigenen Katalog.
- [ ] Der Haupt-Teil baut den Dienst selbst aus den Ports `processMetrics` und `systemProcesses`; `routes/all.ts` und `compose.ts` reichen nur diese Ports durch.
- [ ] Entfernen des Eintrags entfernt den Bereich, ohne eine fremde Datei unter `src/` zu ändern (Probe im Test oder dokumentierter Lauf: Eintrag und eigene Dateien raus, `npm run typecheck` grün; bekannte Ausnahmen unter `tests/`: `tests/web/sample-data.ts` und das Beispiel in `request-context.test.ts`).
- [ ] Der Systemmonitor nutzt nur die API der Erweiterungen, wo diese reicht; was fehlt, ist als `unstable` in der API ergänzt und in `docs/breaking-changes.md` genannt.

## Comments

2026-12-17 (Orchestrator): angepasst an Spike 02 und Entscheidung des Nutzers: Der Systemmonitor ersetzt die Inbox als erste Kern-Erweiterung (Inbox: Ticket 08). Datei umbenannt von `04-inbox-als-erste-kern-erweiterung.md`.
