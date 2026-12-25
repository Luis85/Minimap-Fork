# Abgleich mit `main`: ein Server je Session (#351)

Geprüft auf `0479da580ff339f520dd2991ca00e4584dda28ca` (`pr-369/main-351`), 25. Dezember 2026: drei Sichten (Produktcode, Tor und Entscheidungen, Tests und Doku), je mit Gegenprüfer. **Vollständig und richtig, kein P0, kein P1 aus dem Abgleich. Darf gemergt werden, danach `79a04c6f1` (E259).**

- **Code:** Zeilenvergleich über Basis, `main`, Umbau und Merge: nichts verloren, nichts Gelöschtes zurück, nichts doppelt. Alle 32 Operationen (19 im Kern, 13 `interactions.*`) gehen durch das Tor und antworten über CLI, HTTP und stdio gleich. Eine ausgeschaltete Erweiterung ergibt `extension-off`. Fassung 1.6 ist folgerichtig.
- **Sicherheit:** kein Weg am Tor vorbei, kein neuer Weg ins Terminal, kein zweiter Schreiber; Token nie in der Befehlszeile.
- **Tests:** `write-plan.test.ts` hat 39 statt 47 `expect`, weil der Umbau (`938de5466`) acht davon wortgleich nach `board-folders.test.ts` verschoben hat. Es fehlt nichts. Alle übrigen Zahlen gehen auf, kein Haken ging verloren.
- **Regeln:** nichts gelockert, zwei Einträge in `core-glieder-erlaubt.ts` sind weggefallen. Die Ausnahme in `ecs-catalog.test.ts` für `own-runs` ist durch ADR 0047, Entscheidung 3 gedeckt; die Stufe dieser Operationen prüft `interaction-operations.test.ts:20`.
- **E259** (`autopilots.list` verlangt „Sehen“) ist im Abgleich noch nicht umgesetzt, beide Eltern hatten „Ansicht“. Behoben auf `79a04c6f1`, geprüft in `abgleich-main-333.md`, kein Konflikt. Beide gehören zusammen in den Stand.
- **Die vier P2 aus den Prüfungen des Art-Directors** (Probe „Entfernen“, Aufzeichnung für `claudeSessionServerConfig`, `ecs.*` ohne Studio, Token des Gedankens ohne Halt) bleiben P2. Beim Token nicht einfach `provider: 'claude'` übergeben: Dann dürfte der nur lesende Gedanke die schreibenden `interactions.*` rufen. Zur Aufzeichnung: Mit falschen Namen der Variablen blieben 206 Testdateien grün; der Test ist nötig.
- **AZ31-10:** Kriterium 2 und 3 von agenten-zugriff/31 sind jetzt prüfbar und passen zum Code. Kriterium 4 ist wegen ABGLEICH-9 noch nicht erfüllt.

Nicht geprüft: Typen, Build, E2E, `quality:change`, ein echter Lauf mit Claude. Das folgt auf dem gemeinsamen Stand. Gegen `pr-369/stand` gibt es sieben Konflikte (ADR 0034, `minimap-cli.ts`, `cli-face.ts` samt Test, `define-operation.ts`, `ecs-decision.ts`, `ecs.ts`); deren Lösung wird am Merge-Commit nachgeprüft.

| Nr. (alle P2) | Stelle | Befund | Vorschlag |
| --- | --- | --- | --- |
| ABGLEICH-6 | `src/shared/agents/model.ts:30` (`readable`) | Das Verhalten eines Agenten nimmt `interactions.*` sowie `ecs.simulate`, `ecs.explain` und `ecs.replay` als `read` an, obwohl sie dort immer scheitern. Heute ohne Wirkung, Agenten aus Projekten gibt es noch nicht | nur Operationen ohne `callers` zulassen, deren Eingabe `{}` annimmt; vor agents-actors-and-personas/77 |
| ABGLEICH-7 | `tests/unit/shared/agent-api/ecs-catalog.test.ts:33`, Plan A11 | Die Ausnahme beruft sich auf E145, das nur A4 ausnimmt | ADR 0047, Entscheidung 3 nennen, auch bei A11 |
| ABGLEICH-8 | `zielarchitektur.md:255, 681, 934`; agenten-zugriff/41 und 45 | beschreiben #351 als offen, Fassung 1.3 und 16 Operationen | auf 1.6 und 32 nachführen |
| ABGLEICH-9 | `GLOSSARY.md`: Aufrufer, Steuern, Vorschlag, Lokale Tür | „Tür“ meint zwei Dinge, „Steuern“ nur das Zeigen | bei Aufrufer „MCP-Endpunkt“ schreiben, „Steuern“ und „Vorschlag“ weiter fassen; Kriterium 4 von agenten-zugriff/31 |

## Merge in den Stand

`84c76d0be0620399c41a3cc6886cea679286f464`: Die Lösung der sieben Konflikte habe ich am Diff gelesen, sie ist **richtig.** Beide Nachträge in ADR 0034 stehen da, `example` und `reasons: {}` gelten zusammen, `cliOutput` nennt erst die falschen Felder, dann die Einzelheit, und jeder Aufrufer übergibt den Katalog an der neuen Stelle. Keine `expect`-Zeile geändert. Der Prüfstand läuft auf diesem Commit noch ohne E259.
