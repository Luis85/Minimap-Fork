# 58: Whiteboard: zieht um

**What to build:** Der Rahmen importiert nichts mehr aus dem Bereich Whiteboard.

**Type:** task

**Blocked by:** 39, 41, 71

**Status:** needs-info

Plan: [App-Rahmen als reine Hülle](../specs/app-rahmen-als-huelle.md) · Stufe 5 · Entscheidungen 1, 9, 27, 28, 35, 44, 58

**Anforderungen:** A4, A6, A11, A17, A21

**Offen:** Worauf der Bereich beim Umzug umstellt (Entscheidung 44), steht erst mit den Anforderungen der Bibliothek fest (Ticket 71); endet die Bibliothek nach G2, entscheidet der Nutzer, ob der Umzug ohne Umstellung läuft.

Größe: 16 Dateien im Bereich; 1 Store unter den Importen des Rahmens. Muster: Ticket 31 (Explorer) und das Rezept in `docs/howto/neue-kern-erweiterung.md`. Die Kriterien unten beschreiben nur den Umzug; die Kriterien der Umstellung trägt Ticket 71 nach.

**Geteilte Dateien:** Erlaubnisliste (Ticket 17), Zuordnung (Ticket 16) und Liste der Importeure (Ticket 18): nur die eigenen Zeilen ändern.

## Abnahmekriterien

- [ ] Die Erlaubnisliste aus Ticket 17 hat keine Zeile mehr, die in den Bereich Whiteboard zeigt: Komponenten, reine Module, Stores und Composables erreicht der Rahmen nur noch über die Beiträge der Erweiterung `whiteboard`.
  - Prüfung: standard · Diff der Erlaubnisliste zeigt nur Streichungen · test
- [ ] Die Dateien des Bereichs, die einen Rahmen-Store importieren, nutzen die schmale API und sind von der Liste aus Ticket 18 gestrichen; eine Ansicht des Bereichs spricht keine andere direkt an.
  - Prüfung: standard · Diff der Liste zeigt die Streichungen · test
- [ ] Das Whiteboard öffnet auch ohne Umgebung wie vorher. `App.vue` → `WhiteboardHost` bleibt auf der Erlaubnisliste, bis Ticket 66 die Art des Beitrags nennt.
  - Prüfung: standard · Bestehende Tests des Whiteboards grün · test
- [ ] Gegenüber `main` ist keine `expect(`-Zeile in bestehenden Tests entfernt oder geändert, in Unit-Tests und E2E; erlaubt sind Importpfade und Mocks der Listen.
  - Prüfung: standard · `git diff main -- tests` zeigt keine entfernte oder geänderte `expect(`-Zeile · manual

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „App-Rahmen als reine Hülle“.
