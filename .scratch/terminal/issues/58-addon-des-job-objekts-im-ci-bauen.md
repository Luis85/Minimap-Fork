---
stage: verify
---

# 58: Addon des Job-Objekts im CI bauen statt als Datei im Repository

**What to build:** Das Addon `native/job-object/` entsteht im Windows-Lauf des CI aus dem Quelltext und kommt von dort ins Paket, statt als gebaute Datei im Repository zu liegen, die niemand gegen den Quelltext prüfen kann.

**Type:** task

**Blocked by:** 25

**Status:** ready-for-agent

ADR: [0018](../../../docs/adr/0018-der-prozessbaum-eines-terminals-endet-ganz.md).

## Abnahmekriterien

- [x] Der Windows-Lauf in `.github/workflows/checks.yml` baut das Addon mit `npm run native:job-object` und führt `npm run test:pty` gegen den frischen Bau aus.
- [x] Der Paketweg nimmt den Bau aus dem CI; `native/job-object/prebuilds/` liegt nicht mehr im Repository, oder ein Lauf prüft, dass der Prebuild aus dem aktuellen Quelltext stammt.
- [x] `node-gyp` steht als ausdrückliche Entwicklungsabhängigkeit in `package.json` (heute kommt es nur über andere Pakete).

## Comments

- 2026-12-10, angelegt aus `terminal/25`: Der Prebuild für win32-x64 entstand dort mit den Build Tools von Visual Studio 2019 und node-gyp 12 gegen die Header von Node 24 (Node-API 8; lädt unverändert in Electron 45.5.0).

- 2026-12-12, Welle 0, Basis `47ca5910c`. 1. Windows-CI und Paket aus frisch gebautem Job-Objekt prüfen, node-gyp ausdrücklich als Entwicklungsabhängigkeit. 2. Für lokale Installationen den bestehenden Weg erhalten und die Herkunft des Prebuilds prüfbar machen.

- 2026-12-12, Gebaut in Welle 2, Prüfung am Ende. `c737a18e4`, `ecc9c6d00`. Lokaler Vergleich mit demselben Werkzeugstand, 5/5 Paketprüfungen und 5/5 native Job-Tests mit Neubau bestanden. Änderungen an Quelle oder vorhandenem Prebuild wurden zurückgewiesen. Der Quellstand und das vorhandene Binärpaket sind per Prüfsumme gebunden. CI baut die ausgelieferte Datei neu. Kein veröffentlichter Lauf.

- 2026-12-12, Integrierter Stand `46a3b850a` unter Windows x64. `npm run check` mit `MINIMAP_TEST_WORKERS=3` bestanden, 773 Dateien, 9.083 Tests bestanden und 36 übersprungen. Typprüfung, Lint, Build, Einstiegsbudget und gemessene Qualität grün. `npm run quality:change -- --base 47ca5910c` bestanden, keine neue Komplexität, Duplikate oder toter Code.
