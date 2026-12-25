# Stand `pr-369/stand-m2`

## M2-TYPEN-1 (P1, owner improvement): Die Typprüfung der E2E-Hilfen ist rot

- **Regel:** Die Typprüfung ist auf jedem Stand grün.
- **Beleg:** `npx tsc --noEmit --incremental false -p tests/e2e/tsconfig.e2e.json` auf `6195ca05c4fba83fac7952452f6d8d416c92b923` und `364ea44b07ec18792d52aa43a4df4d2738529897`: `tests/e2e/run.mjs:157` (TS2704), `tests/e2e/support/main-inspector.mjs:19` (TS2488), `tests/e2e/support/serve-terminal.mjs:76` (TS2339). Auf `pr-369/leitstand` ohne 32 und 34 sauber.
- **Herkunft:** agenten-zugriff/32 und 34. Beide hatte ich freigegeben, ohne dass diese Typprüfung gelaufen war; die Freigaben waren insoweit falsch.
- **Folge:** hält den Prüfstandlauf und den Schnitt M2, nicht M1.

## `5b5ff594e71e3e2a42a1c543bf7ead02ba1654ae`, 25. Dezember 2026

- b97932418 holt `pr-369/stand` 1db700e7e nach: ohne Konflikt, 622 Regeltests grün.
- **BOARD67-4 ist hier weg:** `AGENT_API_VERSION` 1.8, geändert sind sonst nur die Literale in drei Testdateien und einer Journey, wie das Kriterium es verlangt. 56 Tests dieser Dateien grün, die Journey nicht gefahren.
- Rot bleibt **M2-TYPEN-1** (drei Fehler in der Typprüfung der E2E). Bis dahin kein Schnitt.

## M2-TYPEN-1, Nachprüfung `2db130cf5f13d25bb33d1bfb58c0a32079cce2b6` (`pr-369/befunde-m2-typen`)

**Mergebar.** Die Typprüfung der E2E ist grün, 622 Regeltests grün. Drei Dateien, neun Zeilen, keine Unterdrückung, keine geänderte Konfiguration; `Reflect.deleteProperty` wirkt hier wie `delete`, die Antwort des Inspektors wird jetzt mit Schema gelesen. Keine Erwartung geändert. Allein gelesen, E2E nicht gefahren: Das belegt der CI-Lauf auf dem Stand danach.

## Volle lokale Prüfung auf `6195ca05c4fba83fac7952452f6d8d416c92b923`, fertig 25. Dezember 2026, 16:28 UTC

- Unit-Tests: 37.559 grün, 13 rot, genau die auf dieser Maschine auch ohne uns roten. Regeltests im `check:fast` 960 grün.
- Typprüfung der E2E rot (M2-TYPEN-1, behoben auf 2db130cf5). `access-register.test.ts` hatte 452 Zeilen, inzwischen geteilt. `oxlint` in `check:push` brach mit SIGKILL ab (Speicher), der Lauf in `check:fast` ist grün.
- `quality:change` rot: die bekannten Stellen aus QUALITAET-2 und eine neue:

**QUALITAET-3 (P1, owner improvement, hält den Schnitt M2):** *Regel: Eine Änderung darf keinen Befund hinzufügen, kein Wert über kognitiv 15.* `src/main/app/minimap-cli.ts:112` `runMinimapCli` liegt bei kognitiv 18, durch agenten-zugriff/38 (473224a58), auch auf 2db130cf5. Damit wären `quality:health` und die CI eines bereiten Pull Requests rot. Vorschlag: den Weg für Ströme in eine eigene Funktion ziehen, Ausgabe und Exit-Codes gleich lassen. Ich hatte 38 freigegeben, ohne das zu nennen; mein Fehler.


**QUALITAET-3 weg auf `ebc5e41aa1f08d73d0cecf993a850651f340abe7`** (`pr-369/befunde-komplex-cli`, Basis `3ea4f1665`), mergebar für `pr-369/stand-m2`. Hilfe und Ausführung sind eigene Funktionen; Diff Zeile für Zeile gelesen, Verhalten und Reihenfolge gleich, `minimap-cli.ts` ohne Treffer in `fallow health`. 145 Tests der CLI, 625 Regeltests, Typprüfung der E2E grün, keine Erwartung geändert. Den Zufallsvergleich alt gegen neu nennt Improvement, ich habe ihn nicht wiederholt. Auf `stand-m2` bleiben `collect`, `inspect`, `apply` und die Vorlage von `InboxAgentWork.vue` über 15, bis `64f70a7b2` und `1fbc82dbc` dort sind.
