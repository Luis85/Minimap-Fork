# 49: Board: zieht um

**What to build:** Der Rahmen importiert nichts mehr aus dem Bereich Board (Ordner `workflow`).

**Type:** task

**Blocked by:** 39, 71

**Status:** ready-for-agent

Plan: [App-Rahmen als reine Hülle](../specs/app-rahmen-als-huelle.md) · Stufe 5 · Entscheidungen 1, 9, 27, 44, 58

**Anforderungen:** A4, A6, A11, A17, A21

Größe: 233 Dateien im Bereich, 3 davon importieren den Store `view`; 6 Stores unter den Importen des Rahmens. Muster: Ticket 31 (Explorer) und das Rezept in `docs/howto/neue-kern-erweiterung.md`. Nach Entscheidung 44 stellt der Bereich beim Umzug auf die Basis-Komponenten um; ob und worauf, steht erst mit Ticket 71 fest, das die Kriterien dafür hier nachträgt. Bis dahin beschreibt dieses Ticket nur den Umzug.

**Geteilte Dateien:** Erlaubnisliste (Ticket 17), Zuordnung (Ticket 16) und Liste der Importeure (Ticket 18): nur die eigenen Zeilen ändern.

## Abnahmekriterien

- [ ] Die Erlaubnisliste aus Ticket 17 hat keine Zeile mehr, die in den Bereich Board zeigt: Komponenten, reine Module, Stores und Composables erreicht der Rahmen nur noch über die Beiträge der Erweiterung `board`.
  - Prüfung: standard · Diff der Erlaubnisliste zeigt nur Streichungen · test
- [ ] Die Dateien des Bereichs, die einen Rahmen-Store importieren, nutzen die schmale API und sind von der Liste aus Ticket 18 gestrichen; eine Ansicht des Bereichs spricht keine andere direkt an.
  - Prüfung: standard · Diff der Liste zeigt die Streichungen · test
- [ ] `EnvironmentRightSidebar.vue` lädt `workflow/ReviewChat.vue` nicht mehr direkt, oder der Import steht mit Grund in Ticket 66.
  - Prüfung: standard · Import entfällt oder Verweis auf Ticket 66 · manual
- [ ] Board, Backlog und Prüfliste verhalten sich wie vorher.
  - Prüfung: standard · Bestehende Tests des Boards grün; E2E `--affected` · test
- [ ] Gegenüber `main` ist keine `expect(`-Zeile in bestehenden Tests entfernt oder geändert, in Unit-Tests und E2E; erlaubt sind Importpfade und Mocks der Listen.
  - Prüfung: standard · `git diff main -- tests` zeigt keine entfernte oder geänderte `expect(`-Zeile · manual

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „App-Rahmen als reine Hülle“.
