# 28: Linke Leiste und Ribbon aus dem Register

**What to build:** Die Listen der linken Leiste sind Ansichten ihrer Erweiterung, und jeder Ribbon-Bereich kommt aus den Daten einer Erweiterung; der Rahmen kennt keine Liste der Kern-Bereiche mehr.

**Type:** task

**Blocked by:** 27, 39

**Status:** ready-for-agent

Plan: [App-Rahmen als reine Hülle](../specs/app-rahmen-als-huelle.md) · Stufe 2 · Entscheidungen 1, 36, 58, 60

**Anforderungen:** A2, A4, A6, A21

**Geteilte Dateien:** `components/frame/SidePanel.vue`, `AppRibbon.vue`, `SidebarHeading.vue`, `frame/ribbon*.ts`, `frame/sidebar-lists.ts`, `src/shared/core-ribbon-areas.ts`, `src/shared/ribbon-areas.ts`.

## Abnahmekriterien

- [ ] `SidePanel.vue` zeigt die Liste eines Bereichs über `ViewHost`; `SidebarFeatureList.vue` und `SidebarReviewList.vue` liegen beim Board, `SidebarWorkflowList.vue` bei den Workflows; `frame/sidebar-activity-rows.ts` zieht mit aus dem Ordner des Rahmens.
  - Prüfung: standard · Importe von `SidePanel.vue` in Bereiche: 0 · manual
- [ ] Was im Kopf der Seitenleiste zu einer Ansicht gehört, bringt die Ansicht mit: `SidebarHeading.vue` importiert `sessions/SessionFilterMenu.vue` nicht mehr.
  - Prüfung: standard · Import entfällt; bestehende Tests des Filters grün · test
- [ ] Die Ribbon-Bereiche der Kern-Bereiche stehen in den Daten ihrer Erweiterung; `CORE_PLUGIN_RIBBON_AREAS` ist keine feste Liste von vier mehr. Die IDs der Bereiche bleiben.
  - Prüfung: standard · `tests/unit/shared/plugins/ribbon-areas.test.ts` grün, IDs unverändert · test
- [ ] Listen der linken Leiste aus dem Manifest einer Nutzer-Erweiterung stehen über denselben Weg im Register.
  - Prüfung: standard · Bestehende Tests der Nutzer-Listen grün · test
- [ ] Reihenfolge, Zähler und „Gehe zu“ verhalten sich wie vorher.
  - Prüfung: standard · E2E `--affected` und der Kern grün · test
- [ ] Gegenüber `main` ist keine `expect(`-Zeile und keine Eingabe eines Falls in bestehenden Tests entfernt oder geändert, in Unit-Tests und E2E; erlaubt sind Importpfade und Mocks der Listen, dazu die Ausnahmen unten (Entscheidungen 95 und 116).
  - Prüfung: standard · `git diff main -- tests` zeigt keine entfernte oder geänderte `expect(`-Zeile oder Eingabe außer den genannten · manual

Ausnahmen von der Testregel (Zeilen nach dem Stand `76be9f239`, beim Bau neu abgleichen):

- `tests/unit/shared/plugins/ribbon-areas.test.ts`, Zeilen 36 bis 41: Der Fall zählt die Bereiche der Kern-Erweiterungen auf, dazu kommen die festen. Erwartet wird die um sie ergänzte Aufzählung; die Reihenfolge von `RIBBON_AREAS` darunter bleibt.
- Derselbe Test, Zeile 157: `workspace` steht ohne laufende Erweiterung. Das bleibt so: Eine feste Kern-Erweiterung gilt für `areaRuns` immer als laufend. Keine Ausnahme nötig.

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „App-Rahmen als reine Hülle“.
- 2026-12-25, nachgetragen: `frame/sidebar-activity-rows.ts` blieb in Ticket 20 liegen, weil `SidebarWorkflowList.vue` es noch im Rahmen nutzt. Es nutzen Workflows und Agenten-Postfach; wohin es zieht, entscheidet sich mit diesem Ticket.
- 2026-12-25, nachgezogen mit den Entscheidungen 95 bis 110 (dritte Prüfung, Ticket 15).
- 2026-12-25, nachgezogen mit den Entscheidungen 112 bis 118 (Nachprüfung, Ticket 15).
