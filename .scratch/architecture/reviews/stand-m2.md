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
