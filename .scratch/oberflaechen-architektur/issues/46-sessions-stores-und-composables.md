# 46: Sessions: Stores und Composables

**What to build:** Die Stores und Composables der Sessions erreicht der Rahmen nur noch über Beiträge und Ansichten.

**Type:** task

**Blocked by:** 39, 44, 45, 71

**Status:** ready-for-agent

Plan: [App-Rahmen als reine Hülle](../specs/app-rahmen-als-huelle.md) · Stufe 5 · Entscheidungen 1, 9, 26, 27, 44, 58

**Anforderungen:** A4, A6, A11, A17, A21

Größe: 6 Stores der Sessions unter den Importen des Rahmens. Muster: Ticket 31 (Explorer) und das Rezept in `docs/howto/neue-kern-erweiterung.md`. Nach Entscheidung 44 stellt der Bereich beim Umzug auf die Basis-Komponenten um; ob und worauf, steht erst mit Ticket 71 fest, das die Kriterien dafür hier nachträgt. Bis dahin beschreibt dieses Ticket nur den Umzug.

**Geteilte Dateien:** Erlaubnisliste (Ticket 17), Zuordnung (Ticket 16) und Liste der Importeure (Ticket 18): nur die eigenen Zeilen ändern.

## Abnahmekriterien

- [ ] Die Erlaubnisliste aus Ticket 17 hat keine Zeile mehr, die in den Bereich Sessions zeigt: Komponenten, reine Module, Stores und Composables erreicht der Rahmen nur noch über die Beiträge der Erweiterung `sessions`.
  - Prüfung: standard · Diff der Erlaubnisliste zeigt nur Streichungen · test
- [ ] Die Dateien des Bereichs, die einen Rahmen-Store importieren, nutzen die schmale API und sind von der Liste aus Ticket 18 gestrichen; eine Ansicht des Bereichs spricht keine andere direkt an.
  - Prüfung: standard · Diff der Liste zeigt die Streichungen · test
- [ ] Keiner der 6 Stores der Sessions aus der Zuordnung steht mehr unter den Importen des Rahmens; `TitleAttention.vue` und `SidebarWorkspaceList.vue` bekommen, was sie zeigen, über Beiträge.
  - Prüfung: standard · Erlaubnisliste ohne Stores der Sessions · test
- [ ] Die Invarianten aus Ticket 44 halten.
  - Prüfung: critical · Tests aus Ticket 44 · test
- [ ] Gegenüber `main` ist keine `expect(`-Zeile in bestehenden Tests entfernt oder geändert, in Unit-Tests und E2E; erlaubt sind Importpfade und Mocks der Listen.
  - Prüfung: standard · `git diff main -- tests` zeigt keine entfernte oder geänderte `expect(`-Zeile · manual

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „App-Rahmen als reine Hülle“.
