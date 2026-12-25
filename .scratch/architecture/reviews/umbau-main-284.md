# Umbau: `main` mit #284 (Releases) nachgeführt

Geprüft: Merge `e8add54364c496c74ad1e6ede23250d0f0244165` (`pr-369/main-284`: `pr-369/stand` 1db700e7e und `main` 2aa834abd), 25. Dezember 2026. Allein gelesen, geprüft ist die Handarbeit im Merge, nicht der Inhalt von #284.

**Mergebar, kein Befund.**

- `src/shared/workflow/markdown.ts`: `bucketMark` aus `main` und der schärfere Ausdruck `MARK_ON` des Umbaus sind beide erhalten.
- Der neue Testfall aus `main` (`releases/` mit nur `plan/`) steht jetzt in `board-folders.test.ts`; die übrigen Zeilen in `write-plan.test.ts` hatte der Umbau schon dorthin gezogen. Keine Erwartung verloren oder geändert.
- Kit neu gebaut: bytegleich mit dem abgelegten Bündel.
- 625 Regeltests, Typprüfung der E2E und `quality:static` grün; 4368 Tests zu Board, Releases und Kit grün.

Nicht geprüft: `vue-tsc`, ganze Suite, E2E; das belegt der CI-Lauf auf dem Stand danach.
