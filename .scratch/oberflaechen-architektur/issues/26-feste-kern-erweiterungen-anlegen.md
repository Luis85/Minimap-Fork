# 26: Die 15 festen Kern-Erweiterungen anlegen und die Gruppe „Immer an“

**What to build:** Die 15 neuen festen Kern-Erweiterungen stehen als Hülle in den Listen, und Einstellungen › Erweiterungen zeigt alle festen in der eingeklappten Gruppe „Immer an“.

**Type:** task

**Blocked by:** 15

**Status:** ready-for-agent

Plan: [App-Rahmen als reine Hülle](../specs/app-rahmen-als-huelle.md) · Stufe 1 · Entscheidungen 1, 8, 32, 34, 35, 46, 47, 56, 58, 67, 132 bis 136

**Anforderungen:** A4, A6, A21

Abgenommener Clickdummy: [feste-erweiterungen](../prototype/feste-erweiterungen/README.md). Kennungen und Namen stehen im Plan, Abschnitt „Die neuen Kern-Erweiterungen“.

**Geteilte Dateien:** die vier Listen der Erweiterungen (`src/shared/plugins/index.ts`, `src/shared/plugins/contracts.ts`, `src/main/ipc/plugins/index.ts`, `src/renderer/src/plugins/index.ts`) und `scripts/quality/plugin-removal.json`; kein anderes Ticket ändert sie zur selben Zeit.
**Hinweis (Entscheidung 76):** Die Kennungen sind zugleich der Präfix der Operationen ihres Bereichs im Katalog von #369 (`sessions.*`, `board.*`, `settings.*`); Operationen legt dieses Ticket nicht an. erweiterungen/59 aus #369 ersetzt die vier Listen am Ende des Umbaus durch erzeugte Verzeichnisse; nach dem Abgleich werden sie hier neu erzeugt.


## Abnahmekriterien

- [ ] `sessions`, `terminal`, `board`, `workflows`, `explorer`, `preview`, `work-contexts`, `settings`, `costs`, `autopilot`, `agent-access`, `project-map`, `outside-import`, `whiteboard` und `accounts` sind als Kern-Erweiterung mit `switch: 'fixed'` angemeldet, mit Namen in beiden Sprachen aus dem Katalog und noch ohne Beiträge.
  - Prüfung: standard · Unit-Test über die Liste der Kern-Erweiterungen · test
- [ ] Einstellungen › Erweiterungen zeigt die festen in der Gruppe „Immer an“ mit ihrer Zahl (16 mit Git), eingeklappt, unter den schaltbaren; „Fenster“ und „Einrichtung“ stehen nicht mehr in der Liste.
  - Prüfung: standard · Komponententest; Bild aus `npm run live` gegen den Clickdummy `#eingeklappt` · test
- [ ] Ist eine feste Erweiterung fehlgeschlagen, klappt die Gruppe auf, ihre Überschrift nennt die Zahl („Immer an 16 · 1 fehlgeschlagen“), und die Zeile bleibt in der Gruppe mit Wort und Grund.
  - Prüfung: standard · Komponententest gegen den Clickdummy `#eingeklappt&fehlgeschlagen` · test
- [ ] Die Gruppe ist mit der Tastatur bedienbar (Tab zur Überschrift, Enter öffnet), und der Zustand steht als Wort da.
  - Prüfung: standard · Komponententest oder E2E der Tasten · test
- [ ] Die Probe schließt feste Erweiterungen nicht mehr pauschal aus (`isFixed` in `scripts/lib/plugin-removal-ids.mjs`, sein Test, die Matrix des CI-Jobs „Probe Entfernen“): `--list` nennt die 15 neuen, und die Probe besteht für jede, solange sie nur Hülle ist. Besteht sie für `git` nicht, bleibt `git` mit Grund die einzige Ausnahme (architecture/130).
  - Prüfung: standard · Ausgabe von `--list` im Kommentar; der Job „Probe Entfernen“ am Pull Request ist grün · test
- [ ] Gegenüber `main` ist keine `expect(`-Zeile und keine Eingabe eines Falls in bestehenden Tests entfernt oder geändert, in Unit-Tests und E2E, außer für die Gruppe „Immer an“; erlaubt sind Importpfade und Mocks der Listen, dazu die Ausnahmen unten (Entscheidungen 132, 133).
  - Prüfung: standard · `git diff main -- tests` zeigt keine entfernte oder geänderte `expect(`-Zeile oder Eingabe außer den genannten · manual
- [ ] Die Überschrift der Gruppe zeigt mit einem kleinen Dreieck, ob sie offen oder zu ist; ein Vorleseprogramm nennt denselben Zustand (Entscheidung 136).
  - Prüfung: standard · Komponententest; Bild aus `npm run live`, offen und zu · test

Ausnahmen von der Testregel, vom Nutzer am 25.12.2026 bestätigt:

- `tests/unit/main/ipc/plugins/worktrees.test.ts` ab Zeile 54, Aufzählung aller Haupt-Teile: um die 15 neuen Kennungen ergänzt.
- `tests/unit/renderer/src/extensions/core-entries.node.test.ts` ab Zeile 185, Einträge der Liste der Erweiterungen: um die 15 festen ergänzt.
- `tests/unit/shared/plugins/registry.test.ts` ab Zeile 109, Erweiterungen ohne eigenen Vertrag: um die 15 Hüllen ergänzt.
- `tests/lint/core-glieder-erlaubt.ts`, `ALLOWED`: 15 leere Einträge; sie erlauben kein Glied von `core`.
- `tests/lint/ereignisse-der-erweiterungen.test.ts`: eine einzelne Ausnahme für die Kennung `terminal` mit Grund (Entscheidung 132); Ticket 48 streicht sie.

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „App-Rahmen als reine Hülle“.
- 2026-12-25, nachgezogen mit den Entscheidungen 132 bis 136: Ausnahmen zeilengenau, Kriterium zum Dreieck.
