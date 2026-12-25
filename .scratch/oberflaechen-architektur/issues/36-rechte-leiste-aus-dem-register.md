# 36: Rechte Leiste: der gewählte Inhalt aus dem Register

**What to build:** Die rechte Leiste zeigt ihren gewählten, gemerkten Inhalt über `ViewHost`; die vorübergehende Wahl (`rightContent`, heute „standard“ oder „git“) ist keine feste Menge mehr.

**Type:** task

**Blocked by:** 26, 34

**Status:** ready-for-agent

Plan: [App-Rahmen als reine Hülle](../specs/app-rahmen-als-huelle.md) · Stufe 3 · Entscheidungen 36, 41, 50, 58, 96, 102

**Anforderungen:** A3, A10, A21

**Geteilte Dateien:** `stores/drawer.ts`, `stores/right-sidebar.ts`, `components/frame/RightSidebarContent.vue`, `frame/sidebar-memory.ts`, `src/main/adapters/app-data/right-sidebar-store.ts`.

## Abnahmekriterien

- [ ] Der gemerkte Inhalt (`right-sidebar.json`) liest sich weiter und zeigt dasselbe wie vorher; geschrieben werden weiter die heutigen Namen.
  - Prüfung: critical · Unit-Test mit einem gespeicherten Stand von vor der Änderung · test
- [ ] Die Git-Leiste steht als Ansicht mit `remember: false` rechts und gibt nach dem Schließen den gemerkten Inhalt frei; `rightContent` wird wie heute nie gespeichert.
  - Prüfung: standard · Unit-Test · test
- [ ] `RightSidebarReading.vue` und `RightSidebarComposer.vue` liegen bei den Sessions; `RightSidebarContent.vue` importiert keinen Inhalt eines Bereichs.
  - Prüfung: standard · Importe von `RightSidebarContent.vue` in Komponenten von Bereichen: 0 · manual
- [ ] Ein gewählter Inhalt, den niemand mehr anmeldet, bleibt gemerkt; die Leiste zeigt „nicht verfügbar“ und nach dem Einschalten wieder den Inhalt.
  - Prüfung: critical · Unit-Test vor und nach dem Anmelden · test
- [ ] Gegenüber `main` ist keine `expect(`-Zeile in bestehenden Tests entfernt oder geändert, in Unit-Tests und E2E; erlaubt sind Importpfade und Mocks der Listen.
  - Prüfung: standard · `git diff main -- tests` zeigt keine entfernte oder geänderte `expect(`-Zeile · manual

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „App-Rahmen als reine Hülle“.
- 2026-12-25, aus Ticket 13: Git-Leiste (`rightBars`) und Prüf-Chat (`workflow/ReviewChat.vue`) werden Ansichten in `right`, gezeigt mit `showRight(…, { remember: false })`; der gemerkte Inhalt bleibt darunter montiert. Startanzeige und vorab getippte Tasten verlassen `RightSidebarContent.vue` ([Importe ohne klare Stufe](../research/importe-ohne-stufe.md)).
- 2026-12-25, Person: Der Weg aus Ticket 13 ist angenommen (Entscheidung 90).
- 2026-12-25, nachgezogen mit den Entscheidungen 95 bis 110 (dritte Prüfung, Ticket 15).
