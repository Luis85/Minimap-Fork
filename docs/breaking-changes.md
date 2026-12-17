# Was nicht still brechen darf

Namen, die außerhalb des Codes leben: in Dateien auf der Platte, in Tastenbelegungen, in Skripten von Nutzern. Wer einen davon ändert, schreibt hier, warum und wie alte Stände weiter gelesen werden. Angelegt in app-rahmen/50 (Politur 4.2).

## Befehls-IDs

Die IDs der Befehle und Menüeinträge sind stabil (Kopf von `src/shared/commands.ts`; Register auch in `src/shared/app-menu-commands.ts`, `src/shared/entry-menu-commands.ts`; die Kürzel stehen seit app-rahmen/49 dort beim Befehl). Sie sind die `id` im nativen Menü, die Werte von `data-command` und von `app.commandRequested`; E2E klickt über sie. Ein Befehl bekommt einen neuen Namen nur mit neuer ID; die alte fällt weg, statt etwas anderes zu tun.

## Schlüssel der Einstellungen

Die Schlüssel in `userData/settings.json` sind die Schlüssel der Liste `SETTINGS` (`src/shared/settings.ts`). Stand 2026-12-10: `autoSave`, `language`, `sidebarWidth`, `sidebarCollapsed`, `sidebarTabs`, `backlogCollapsed`, `workflowOpenOnly`, `workflowLayout`, `workflowTicketSession`, `workflowBugSession`, `setupHintDismissed`, `setupOffered`, `setupAutoOffer`. Ein Schlüssel wird nicht umbenannt; ein Wert, der nicht mehr passt, gilt als Vorgabe (kein Absturz). Eine Datei dieses Stands liegt als `fixtures/app-settings/settings-2026-12.json` und muss lesbar bleiben.

## Formate auf der Platte

- Dateien der App in `userData` (`APP_FILES` in `src/main/ports/app-data.ts`): JSON-Objekt mit `version`; eine neuere `version` bleibt unverändert, eine kaputte Datei wird beiseitegelegt (`<name>.corrupt-<Zeitstempel>`).
- Dateien der Umgebung: Tickets unter `.scratch/` (Format in `docs/agents/issue-tracker.md`), `.minimap/workflow.json`.
- Journal der Ereignisse unter `userData/events/` (erweiterungen/15): JSON-Zeilen je Tag, eine Hülle je Zeile, Format und Ort in [ereignisse.md](ereignisse.md#journal-und-cursor). Die CLI (the-minimap-cli) liest es ohne App; Dateinamen, Hülle und Cursor (`<startkennung>:<nummer>`) ändern sich nur mit einem Eintrag hier.

## Liste der Brüche

Noch keiner.

## Erweiterungs-API

Die Plugin-API (`@minimap/extension-api`, Bereich `.scratch/erweiterungen/`, ADR 0021) hat bis zu einer öffentlichen Veröffentlichung kein Semver-Versprechen. Jede Änderung an ihr, an `extension.json` oder an den Behältern für Beiträge steht hier mit Datum, Grund und dem Weg für bestehende Erweiterungen; Teile mit `unstable` dürfen sich ändern, stehen aber trotzdem hier. Eine Erweiterung nennt in `minAppVersion` die älteste Version, mit der sie läuft. Befehls-IDs von Erweiterungen sind namensräumig (`<id>.<befehl>`) und so stabil wie die des Kerns.

**Namen von Kern- und Nutzer-Erweiterungen** (erweiterungen/03, Stand 17. Dezember 2026): Eine Kern-Erweiterung behält die Namen, die ihr Bereich vor dem Umzug in die Liste hatte: Bereiche und Kanäle des Vertrags (`inbox.*`, `inbox-access.*`, `monitor.*`), Befehls-IDs (`system-monitor`, nicht `system-monitor.open`) und Schlüssel in `settings.json`. Ein Umzug in die Liste bricht darum weder CLI noch Manifest, E2E oder gespeicherte Einstellungen, und es braucht keine Migration. Nur Nutzer-Erweiterungen (`origin: 'user'`) bekommen Namensräume: Kanäle unter `ext.<id>.*` (sonst scheitert der Start mit `plugin-channel`), Befehle als `<id>.<befehl>` und Einstellungen als `<id>.<schlüssel>` (`nameIn` in `src/shared/plugins/define.ts`). IDs von Erweiterungen und Namen ihrer Befehle bestehen aus Kleinbuchstaben, Ziffern und `-`, damit die CLI sie ohne Anführungszeichen nennt (Q24). Trägt eine Kern-Erweiterung einen Namen des Kerns, scheitert die Typprüfung (`plugin-collision:<name>`); tragen zwei Erweiterungen denselben, scheitert der Start (`plugin-duplicate:<art>:<name>`).

**Systemmonitor in der Liste; `unstable` bis API v1** (erweiterungen/04, Stand 17. Dezember 2026): Der Systemmonitor ist die erste Kern-Erweiterung. Seine Namen bleiben (`monitor.*`, `system-monitor`, keine Einstellung); nur der Menütext liegt jetzt unter `systemMonitor.menu` statt `menu.diagnostics.systemMonitor` im Katalog. Was er braucht und die API der Erweiterungen noch nicht als eigene Fläche hat, nutzt er über zwei Stellen, die `unstable` sind und mit API v1 (erweiterungen/09) einem Kontextobjekt weichen: `parts` im Haupt-Teil (`defineMainPlugin`, `routes(router, parts)`) reicht Ports und Dienste des Kerns durch (`processMetrics`, `systemProcesses`, `terminals`, `registry`, `scopes`, `log`), und die Fabriken der Fensterbefehle im Renderer-Teil rufen Composables des Kerns (`useSidebarActions().openPage`). Beides steht nur Kern-Erweiterungen offen.

**Dienste, Abhängigkeiten und Behälter; Ports im Bündel** (erweiterungen/05, Stand 17. Dezember 2026): Neu in den Daten `uses` (Q22) und `uiCommands`; im Haupt-Teil `uses`, `provides(parts, used, scope)` und `contributes(own)`, `routes` bekommt als drittes Argument `{ provided, used }` (darf ohne Dienst und ohne `uses` fehlen); im Renderer-Teil `followers`, `searchSources`, `statusItems` und `folderSettings`. Alles ist `unstable` und nur für Kern-Erweiterungen. Geändert: Ports, die nur eine Erweiterung braucht, stehen in `parts.ports` statt oben in `parts` (Systemmonitor: `parts.ports.processMetrics`, `parts.ports.systemProcesses`); `startMainPlugins` nimmt als fünftes Argument `{ parent, contributions }` statt des Elternbereichs. Weg für bestehende Teile: Ports unter `ports` lesen, den Elternbereich als `{ parent }` reichen.

**Liste der Erweiterungen und Schalter** (erweiterungen/07, Stand 17. Dezember 2026): Neu und frei in den Daten `title(m)` (Name in der Liste, liest den eigenen Katalog; ohne ihn steht die `id`) und `settingLabels(m)` (je Schlüssel der Einstellungen ein Titel, bei einer Auswahl `{ title, options }`; ohne Eintrag steht der Schlüssel). Abgeschaltete Erweiterungen stehen mit ihrer `id` in der Einstellung `disabledPlugins` in `settings.json`; Kern-Erweiterungen sind ohne Eintrag an. `routeAll` startet die Haupt-Teile mit `switchMainPlugins` statt `startMainPlugins`; `startMainPlugins` bleibt mit derselben Signatur. `usePluginScopes(parts, { running, stopped })` folgt dem Schalter, ohne zweites Argument wie bisher. Weg für bestehende Erweiterungen: keiner nötig; einen Namen und Beschriftungen der Einstellungen tragen sie mit `title` und `settingLabels` nach.

**Ereigniskatalog des Kerns** (erweiterungen/14, Stand 17. Dezember 2026): Neu sind die Ereignisse `session.status-changed`, `session.ended`, `ticket.created`, `ticket.moved`, `environment.opened`, `environment.closed`, `terminal.ended` und `files.changed` mit der Hülle `{ name, id, at, payload }` (Katalog: [ereignisse.md](ereignisse.md)), die Nachricht `events.subscribe` und `window.minimap.events.on(name, handler)`. `id` hat die Form `<startkennung>:<nummer>`. Einträge des Vertrags der Art `event` tragen jetzt `clients` (ohne Angabe `['window']`). Weg für bestehende Erweiterungen: keiner nötig, es kommt nur etwas hinzu.

Ereignisse (ADR 0027) gehören dazu: Name und Nutzlast jedes Ereignisses des Kerns, das Format des Journals unter `userData/events/` und die Form des Cursors. Die CLI liest das Journal direkt; eine Änderung am Format steht hier mit dem Weg für bestehende Leser.
