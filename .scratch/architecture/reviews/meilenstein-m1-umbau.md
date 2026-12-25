# Meilenstein M1, Umbau: Belege

Wird laufend geführt. **M1 ist noch nicht erreicht**; es zählt nur, was auf dem Commit des Schnitts belegt ist.

| Beleg | Stand | Commit |
| --- | --- | --- |
| Probe „Entfernen“ für `interactions` und `inbox` | Vorlauf grün laut Merge-Koordinator, Ausgabe nicht von mir gesehen. Selbst nachgesehen: Die Listen der geduldeten Dateien sind in `plugin-removal.json` für keine Erweiterung länger als auf `main` (`inbox`: dieselben 32) | `7b67d62f4a1fb740351e6385447ff826cba43c5d`; auf dem Schnitt noch einmal |
| U-A1, U-A8, U-A11, U-A13, U-A24 | offen | Schnitt |
| `npm run wertstrom:spur` für den Plan | offen | Schnitt |
| voller `npm run check` | offen | Schnitt |
| CI-Lauf | offen | Schnitt |

## Schnitt M1 auf `d8695a76f9fe8188ac6ff147e421ca45c2f9df2f`, 25. Dezember 2026, 18:45 UTC

**Hält wegen QUALITAET-4 (P1, owner improvement).** CI-Lauf 51828361282 grün (Entwurf: Schnellprüfung, Build, betroffene Unit-Tests, E2E: die ganze erste Stufe, 264 von 264 Fällen, auch `vorschlag-einschalten` und `dev-browser-fassung:85`).

- **QUALITAET-4 (P1):** *Regel: Jeder Befund zu Komplexität oder CRAP blockiert (`npm run check`; „Coverage und fallow“ in der CI).* `npm run quality:health` mit der Coverage des vollen Laufs endet mit 1, auch auf genau diesem Commit: `scripts/project-kit/run.ts:98` `runKit` (zyklomatisch 12, CRAP 43,1) und `scripts/dev/wertstrom-command.ts:13` `wertstrom` (11, CRAP 37,1). Beide Dateien sind neu, nicht aus `main`. Der Entwurf überspringt diesen Job, ein bereiter Pull Request würde daran rot. Beide Funktionen sind voll getestet (67 von 67 und 16 von 16 Anweisungen). `vitest.config.ts` misst unter `scripts/` aber nur `.mjs`, darum schätzt fallow. Vorschlag: beide teilen, bis je Funktion höchstens 9 zyklomatisch bleiben (10 ergäbe 31,6 bei Grenze 30). Alle `.ts` unter `scripts/` mitzumessen ist kein kleiner Weg: In der Probe meldete es 13 andere Funktionen.
- **Volle Prüfung** (`npm run check`, `MINIMAP_TEST_WORKERS=2`) auf dem Stand, der sich vom Schnitt nur in Ticket 37, `baubericht.md` und drei Zeilen in `plugin-removal.json` unterscheidet: Abhängigkeiten, Format, Typen, Lint, Build und Budget bestanden. Tests: 40.712 grün, 13 rot, genau die von dieser Maschine bekannten. Sieben davon sind ohne das Vorrecht von root auf dem Schnitt selbst grün; die sechs aus `git-launch` und `git-terminal` bleiben hier rot. Statische Prüfungen grün, CRAP rot wie oben.
- **Auf dem Schnitt grün:** `quality:static`, 642 Regeltests, 54 Tests um die zurückgeholten Dateien, E2E-Typen; Proben „Entfernen“ für `inbox` und `interactions` laut Merge.
- **Eigenes Versäumnis:** Die geschätzten CRAP-Werte führt `quality:change` in einer eigenen, nicht blockierenden Gruppe. Bei der Freigabe des Kits habe ich sie nicht als Hindernis erkannt.

**Dokumente zum Schnitt, `pr-369/m1-dokumente` `82b638b0724274ff5b09ae55b9a1e34d6e582e12`: mergebar.** Umfang `d8695a76f..82b638b07`, nur `.md`, drei Merges ohne Konflikt: Plan mit E278 bis E290 (gleich dem geprüften Stand), acht Tickets zu Fehlern aus `main` (E279), Baubericht, Zahlen in `docs/architecture.md` (144 Freigaben, 83 Dateien, nachgezählt), gekürzte Rechnerpfade. Zwei gebaute M1-Tickets bekommen je ein Kriterium, beide erfüllt: geteilte-domaene/12 (Fassung 4 im Parser, `azure-records.test.ts`) und 17 (Fassung 4 im Kit, Test und Probe mit der ausgelieferten Vorlage). 1296 Regeltests und `quality:static` grün.

**QUALITAET-4 behoben, `pr-369/befunde-komplex-m1` `e2ce81ffac785f3d49d0fe8e4e6300c221dbdcee`: mergebar.** Nur `run.ts`, `wertstrom-command.ts` und das neu gebaute Kit. `quality:health` mit der Coverage der vollen Suite: 0 Funktionen über einer Schwelle. `quality:static` und 118 Tests grün, keine `expect(`-Zeile geändert. Vorlage neu gebaut gleich der eingecheckten. Alt gegen neu: Kit in 66 Aufrufen gleich bis auf die eigene Prüfsumme in `version`, `wertstrom:spur` in fünf Aufrufen gleich.
