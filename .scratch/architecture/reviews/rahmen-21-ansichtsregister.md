# App-Rahmen, Ticket 21: Ansichtsregister und `views`

Geprüft auf `9e442ca491cc2218f669055c0e81e9175877a439` gegen `cbddabf52`, 25. Dezember 2026: zwei Prüfer, ein Gegenprüfer. **Hält wegen RAHMEN21-1 (P1).** Kein P0.

| Kriterium | Urteil |
| --- | --- |
| 1 `views`, `stored` Pflicht, Nachschlagen | erfüllt; ohne `stored` übersetzt die Datei nicht (Rücknahme macht die Typprüfung rot) |
| 2 gleicher Name braucht `takes` | erfüllt, in beiden Folgen getestet |
| 3 zwei gleiche Typ-IDs | **verfehlt**, siehe RAHMEN21-1; die erste läuft weiter |
| 4 `eager` nur im Kern, Liste leer | erfüllt, drei Rücknahmen machen Tests rot |
| 5 Manifest übersetzt, echtes abgelehnt | erfüllt, auch bei `null`, `0`, `[]` und `{}` |
| 6 `unstable`, erzeugte Typen | erfüllt |
| 7 keine geänderte Erwartung | erfüllt, einzige entfernte Zeile ist ein Import |

## Befunde (owner rahmen)

- **RAHMEN21-1 (P1):** *Regel (Kriterium 3, A3): Bei zwei gleichen Typ-IDs scheitert der Start der zweiten Erweiterung, mit Grund.* `src/renderer/src/stores/plugin-slots.ts:47` (`active`) und `:96` (`known`), `plugin-register.ts:36`. Zwei gleiche Typ-IDs gibt es nur bei gleicher Erweiterungs-ID, und diese beiden Listen filtern nur nach der ID. Nachgestellt mit zwei Teilen `canvas`: Statuswörter `[{n:1},{n:2}]`, beide Folger starten, `views.failed` nennt `name-conflict`, `usePluginStates().failures` ist leer. Der zweiten fehlen also nur die Ansichten, und niemand sieht den Grund. Der Test ab `view-register.node.test.ts:268` bleibt dabei grün. Heute nicht auslösbar, weil `rendererPlugins` ein Satz je ID ist; das Kriterium verlangt den Fall trotzdem. Vorschlag: `active` und `known` nur aus den eingetragenen Teilen bilden, den Grund zeigen und im Test einen Beitrag der zweiten mitprüfen.
- **RAHMEN21-2 (P2):** *Regel: Eine gescheiterte Erweiterung läuft nicht.* Scheitert eine Erweiterung im Fenster an ihren Ansichten, erfährt der Hauptprozess nichts, ihre Routen und Operationen laufen dort weiter (`plugin-register.ts:36–41`, `src/main/ipc/plugins/switch.ts`; gelesen, nicht nachgestellt). Ein Test hält Konflikte aus der ausgelieferten Liste fern. Vorschlag: die Grenze im Kopf der Datei und im Ticket nennen, vor der Öffnung für Nutzer-Erweiterungen lösen.
- **RAHMEN21-3 (P2):** *Regel: Eine unbrauchbare Endung wirkt nicht still.* `manifest-to-plugin.ts:166`, `define.ts:451`. Nachgestellt: `files: ['canvas']` in der Manifest-Form wird zur leeren Liste, die Ansicht gilt dann für alle Dateien (heute nur im Test erreichbar). `files: ['.Canvas']` im Kern findet nie eine Datei. Vorschlag: jede Endung in `pluginProblem` prüfen (Punkt, klein) und `plugin-view-files` melden, in `viewOf` nicht vorher filtern.

## Fragen der Rahmen-Sitzung

Beides braucht keine Entscheidung des Nutzers: `path` ist schon heute die Angabe des Feldinhalts `file` (`plugins/leaving.ts:28`, A6). `takes` neben `files` erlaubt der Entwurf, es engt nur ein.

**Ausgeführt:** `quality:static`, `quality:change`, Typprüfung der Oberfläche und der E2E, alle 1378 Regeltests, rund 340 Unit-Tests, alles grün. Laufzeit linear in Pfadlänge und Zahl der Ansichten. **Nicht ausgeführt:** Build und Budget, E2E, CI, App.

## Nachprüfung auf `d13fb11b0f94741f59916f486c7db1160f4fdb8f`: frei

Ein Commit, acht Dateien, von mir allein geprüft. RAHMEN21-1 bis 3 sind erledigt.

- **RAHMEN21-1:** `active` und `known` nehmen beim Kern nur noch eingetragene Teile. Ohne die Änderung wird der neue Fall rot. Der Grund steht in `views.failed`, nicht in der Liste der Erweiterungen; das trägt das Kriterium, denn die Liste hat je ID eine Zeile, und die gehört der laufenden ersten.
- **RAHMEN21-2:** Die Grenze steht im Kopf von `plugin-register.ts` und im Ticket, zu lösen vor der Öffnung für Nutzer-Erweiterungen.
- **RAHMEN21-3:** `pluginProblem` prüft jede Endung; ohne die Prüfung werden fünf Fälle rot.

Umgedreht ist eine Erwartung in `views.test.ts`; die Datei ist neu mit diesem Ticket, im Bestand ist keine geändert. Grün: 1656 Tests (Register, Erweiterungen, Stores), `quality:static`, `quality:change`, Typen (web, node). Regeltests, Build und Budget auf diesem Commit laut Rahmen grün. E2E und CI liefen nicht; sie kommen mit dem Push auf #3.
