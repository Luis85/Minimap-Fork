# 20: Fachdateien ohne Region aus dem Rahmen in ihren Bereich

**What to build:** Fachdateien, die im Ordner des Rahmens liegen und nur von ihrem Bereich importiert werden, ziehen in den Ordner ihres Bereichs.

**Type:** task

**Blocked by:** 17

**Status:** ready-for-agent

Plan: [App-Rahmen als reine Hülle](../specs/app-rahmen-als-huelle.md) · Stufe 0 · Entscheidungen 9, 60

**Anforderungen:** A1, A21

Nicht hier: Fachdateien, die eine Region zeigt (Listen der Seitenleiste, `StartingSessionPane.vue`, `RightSidebar*`, `ProviderQuota*`); sie ziehen mit ihrer Stufe. `frame/worktree-here.ts` und `frame/studio-sidebar-follow.ts` importiert der Rahmen selbst; sie stehen in Ticket 66.

## Abnahmekriterien

- [ ] `frame/checkout-parts.ts` liegt bei Git (`git-bar`), `components/frame/RasterNotice.vue` bei den Sessions, `frame/studio-layout.ts` beim Design-Studio, `frame/sidebar-activity-rows.ts` bei den Workflows, `components/extensions/ExtensionDevelopmentSection.vue` bei der Kern-Erweiterung `extension-development`.
  - Prüfung: standard · Kein Importeur dieser Dateien liegt im Rahmen · manual
- [ ] Für jede Datei, die doch ein Importeur aus dem Rahmen hält, steht sie mit dem Importeur im Kommentar und bleibt, wo sie ist.
  - Prüfung: review · Kommentar nennt Datei und Importeur · manual
- [ ] Die Erlaubnisliste aus Ticket 17 ist um die Importe dieser Dateien kürzer.
  - Prüfung: standard · Diff der Erlaubnisliste zeigt nur Streichungen · test
- [ ] Gegenüber `main` ist keine `expect(`-Zeile in bestehenden Tests entfernt oder geändert, in Unit-Tests und E2E; erlaubt sind Importpfade und Mocks der Listen.
  - Prüfung: standard · `git diff main -- tests` zeigt keine entfernte oder geänderte `expect(`-Zeile · manual

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „App-Rahmen als reine Hülle“.
- 2026-12-25, gebaut auf `18e676a9f` (Ticket 17 gemergt): drei der fünf Dateien sind umgezogen, zwei bleiben, weil ein Importeur im Rahmen sie hält.
  - **Umgezogen**, mit ihren Tests per `git mv`:
    - `frame/checkout-parts.ts` → `git-bar/checkout-parts.ts`. Einziger Importeur: `components/git-bar/GitStatusToggle.vue`.
    - `components/frame/RasterNotice.vue` → `components/sessions/RasterNotice.vue`. Einziger Importeur: `components/sessions/NewSessionPlace.vue`.
    - `components/extensions/ExtensionDevelopmentSection.vue` → `components/extension-development/ExtensionDevelopmentSection.vue` (neuer Ordner). Einziger Importeur: `plugins/extension-development/index.ts`. `scripts/quality/plugin-removal.json` nennt jetzt den Ordner und den der Tests.
    - Zwei Kopfkommentare nannten Dateien, die das Modul nicht mehr nutzen (`EnvironmentStatusBar.vue`, `EnvironmentView.vue`); sie nennen jetzt `GitStatusToggle.vue` und `NewSessionPlace.vue`.
  - **Bleiben:**
    - `frame/studio-layout.ts`: `stores/sidebar.ts` (Klasse Rahmen in `classes.json`) importiert `leftCollapsed`, `studioFoldsLeft`, `STUDIO_PAGE` und `STUDIO_RIGHT_WIDTH`. Die übrigen fünf Importeure liegen außerhalb des Rahmens: `use-studio-draft`, `browser-tabs`, `studio`, `studio-notes`, `studio-assistants/interviews`.
    - `frame/sidebar-activity-rows.ts`: `components/frame/SidebarWorkflowList.vue` importiert `workflowListTarget` und `workflowRows`. Diese Liste ist selbst eine Fachdatei, liegt aber noch im Ordner des Rahmens, weil eine Region sie zeigt. Zöge das Modul vor ihr um, bräuchte ihr Import eine neue Zeile auf der Ausgangsliste. Weitere Importeure: `agent-inbox/sidebar-rows.ts` und `components/agent-inbox/SidebarInboxList.vue`.
  - **Ausgangslisten:** 7 Zeilen gestrichen, keine neu: 368 → 361 Zeilen, Fachdateien im Ordner des Rahmens 16 → 13, Importe 352 → 348. `extension-development.txt` ist damit leer und gelöscht. Die Obergrenze 381 in `rahmen-liste.test.ts` ist unverändert.
  - **Geprüft:** `rahmen-liste` (53 Tests), `plugin-removal-list` (7), `zone-der-erweiterungen` (46), die beiden umgezogenen Tests (4 und 6), `EnvironmentView` (15 und 8 SSR) und `SettingsExtensions` (9) grün; `vue-tsc` für `tsconfig.web.json` ohne Fehler; `fallow architecture --cycles` ohne Fund; ESLint, oxlint und oxfmt auf die geänderten Dateien. Dieses Ticket ändert in `tests` nur zwei Importzeilen; auch gegenüber `main` ist keine `expect(`-Zeile entfernt oder geändert.
  - **Offen:** Zwei Dateien des ersten Kriteriums bleiben nach dem zweiten liegen. Kein Ticket nennt sie für später. `sidebar-activity-rows.ts` kann mit `SidebarWorkflowList.vue` umziehen (Ticket 28), `studio-layout.ts` erst, wenn `stores/sidebar.ts` das Studio nicht mehr kennt; das braucht ein Ticket.
