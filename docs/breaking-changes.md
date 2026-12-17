# Was nicht still brechen darf

Namen, die außerhalb des Codes leben: in Dateien auf der Platte, in Tastenbelegungen, in Skripten von Nutzern. Wer einen davon ändert, schreibt hier, warum und wie alte Stände weiter gelesen werden. Angelegt in app-rahmen/50 (Politur 4.2).

## Befehls-IDs

Die IDs der Befehle und Menüeinträge sind stabil (Kopf von `src/shared/commands.ts`; Register auch in `src/shared/app-menu-commands.ts`, `src/shared/entry-menu-commands.ts`; die Kürzel stehen seit app-rahmen/49 dort beim Befehl). Sie sind die `id` im nativen Menü, die Werte von `data-command` und von `app.commandRequested`; E2E klickt über sie. Ein Befehl bekommt einen neuen Namen nur mit neuer ID; die alte fällt weg, statt etwas anderes zu tun.

## Schlüssel der Einstellungen

Die Schlüssel in `userData/settings.json` sind die Schlüssel der Liste `SETTINGS` (`src/shared/settings.ts`). Stand 2026-12-10: `autoSave`, `language`, `sidebarWidth`, `sidebarCollapsed`, `sidebarTabs`, `backlogCollapsed`, `workflowOpenOnly`, `workflowLayout`, `workflowTicketSession`, `workflowBugSession`, `setupHintDismissed`, `setupOffered`, `setupAutoOffer`. Ein Schlüssel wird nicht umbenannt; ein Wert, der nicht mehr passt, gilt als Vorgabe (kein Absturz). Eine Datei dieses Stands liegt als `fixtures/app-settings/settings-2026-12.json` und muss lesbar bleiben.

## Formate auf der Platte

- Dateien der App in `userData` (`APP_FILES` in `src/main/ports/app-data.ts`): JSON-Objekt mit `version`; eine neuere `version` bleibt unverändert, eine kaputte Datei wird beiseitegelegt (`<name>.corrupt-<Zeitstempel>`).
- Dateien der Umgebung: Tickets unter `.scratch/` (Format in `docs/agents/issue-tracker.md`), `.minimap/workflow.json`.

## Liste der Brüche

Noch keiner.

## Erweiterungs-API

Die Plugin-API (`@minimap/extension-api`, Bereich `.scratch/erweiterungen/`, ADR 0021) hat bis zu einer öffentlichen Veröffentlichung kein Semver-Versprechen. Jede Änderung an ihr, an `extension.json` oder an den Behältern für Beiträge steht hier mit Datum, Grund und dem Weg für bestehende Erweiterungen; Teile mit `unstable` dürfen sich ändern, stehen aber trotzdem hier. Eine Erweiterung nennt in `minAppVersion` die älteste Version, mit der sie läuft. Befehls-IDs von Erweiterungen sind namensräumig (`<id>.<befehl>`) und so stabil wie die des Kerns.

Ereignisse (ADR 0027) gehören dazu: Name und Nutzlast jedes Ereignisses des Kerns, das Format des Journals unter `userData/events/` und die Form des Cursors. Die CLI liest das Journal direkt; eine Änderung am Format steht hier mit dem Weg für bestehende Leser.
