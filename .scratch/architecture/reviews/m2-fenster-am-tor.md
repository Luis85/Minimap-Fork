# agenten-zugriff/43: Das Fenster geht durch das Tor der Agenten-API

Geprüft: `bc465a0e9420ded2a9be889ce01e5a833fcf4adc` (`pr-369/agenten-zugriff-43`) gegen `stand-m2` `e8b05e8e5`, 25. Dezember 2026. Zwei Prüfer, einer für den Plan, einer für Sicherheit und Fehlerfälle; die wichtigsten Befunde selbst am Code bestätigt.

**Urteil: hält, nur wegen M2-50.** Der Code erfüllt alle sieben Kriterien; kein P0.

**Was standhielt**

- `owner` entsteht nur aus der Verbindung eines echten Fensters. Tür, CLI, MCP, Handy, Erweiterungs-Host und eingebettete Seiten kommen nicht daran (Arten nachgestellt, Rahmen gelesen).
- Altes und neues Tor antworten Agenten und Clients gleich: 1500 zufällige Folgen mit je 60 Schritten.
- Der Blick im Composer trifft immer das rufende Fenster. 150 zufällige Läufe mit Strömen enden ohne Abonnenten.
- Die acht Operationen aus E268 und die 13 `interactions.*` antworten dem Fenster `no-access`.
- Keine Erwartung schwächer, keine Ausnahmeliste verlängert.

| Kriterium | Stand |
| --- | --- |
| 1, 2, 4, 5, 6 | belegt |
| 3 | belegt per E2E, für Erweiterungen aus einem Ordner; Grenzen stehen im Ticket |
| 7 | Code stimmt, der verlangte Test der Liste fehlt: M2-50 |

## M2-50 (P1, owner rahmen): Kein Test hält die Liste aus E268 fest

- **Regel:** Kriterium 7, Prüfung „critical“: „Test, der die Liste festhält“.
- **Beleg:** In einer Kopie fünf weitere Operationen in `needsHolder` gehüllt, darunter `ecs.list` und `catalog.list`: Von 5469 Tests wurde keiner deswegen rot.
- **Folge:** Das Fenster kann Operationen verlieren, ohne dass es auffällt.
- **Vorschlag:** ein wörtlicher Test über alle Kernoperationen, der je Handler als `owner` fragt und genau die acht verlangt.

## P2, owner rahmen

- **M2-51:** `gate.ts` baut die Frage als `{ caller, required: access, ...scope }`; ein `scope` mit eigenem `required` gewänne. Vorher gewann `required`. Kein Handler tut das heute.
- **M2-52:** Antwortet `scope` eines Stroms nie, gibt Abbestellen den Platz nicht frei; nach 32 heißt es `too-many-streams` bis zum Neuladen (nachgestellt). Wirft `send`, bleibt eine unbehandelte Ablehnung. Vor dem ersten echten Strom.
- **M2-53:** `whileOpen` gibt es schon in `connection-scope.ts`; `WindowGlance` hat `reason: string`; die Grenze von 100 000 Zeichen misst `ArrayBuffer` und `Map` nicht; Regeltabelle und `src/shared/contract/CLAUDE.md` sind nicht ergänzt; ein Fall `open.session` fehlt in `show-handlers.test.ts`.

## Läufe

1308 Regeltests, alle Typprüfungen, `quality:static` und `quality:change` grün; 6016 Tests grün, 3 rot, alle vorher bekannt. Die Journey `erweiterungen-vertrauen` war neben anderen Läufen einmal rot (ein Fenster kam nicht rechtzeitig), allein zweimal grün. Nicht geprüft: Windows, macOS, echtes Neuladen und Abstürzen, CI.

## Nachprüfung `ca80138532da3985d8a21be3cd461811a9dd3f08`

**Urteil: inhaltlich frei, noch nicht mergebar wegen M2-57.**

- **M2-50 weg:** `owner-refusals.test.ts` ruft jede Kernoperation mit gültiger Eingabe als `owner` durch das Tor und verlangt wörtlich die acht aus E268, dazu die 13 `interactions.*`. **M2-51 weg**, mit Test. M2-52 und M2-53 stehen offen im Ticket.
- 1308 Regeltests, alle Typprüfungen und 374 Tests zu Tor und Fenster hier grün. Keine bestehende Erwartung geändert.

### M2-57 (P1, owner rahmen): Im heutigen Stand sind Typen und ein Test rot

- **Beleg:** Probe-Merge mit `stand-m2` `44192f946`, ohne Textkonflikt. Mit workflow-board/67 verlangt `agentApiHandlers` den Teil `board`: vier Testdateien übersetzen nicht. In `owner-refusals.test.ts` fehlen die drei Operationen `board.*`.
- **Vorschlag:** den Stand hineinmergen, `tests/fakes/agent-board.ts` nutzen, drei Eingaben ergänzen. Die Liste der acht bleibt.

## Nachprüfung `61381c435d46e4305411d319bc78cf91e1a54c24`

**Urteil: frei.** M2-57 ist weg: Der Stand ist hineingemergt, vier Tests geben den Teil `board` mit, drei Eingaben sind ergänzt, die Liste der acht bleibt. Im Probe-Merge mit `stand-m2` `c5b3a993f`: 1312 Regeltests, alle Typprüfungen, `quality:static`, `quality:change` grün; 3120 Tests grün, 2 rot, beide bekannt. E2E: 8 von 9; der rote Fall ist M2-61 und liegt nicht an 43.
