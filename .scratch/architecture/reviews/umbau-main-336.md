# Umbau: `main` mit #336 (Azure DevOps), `pr-369/main-336`

**Mergebar: `3e826505508aed15f809695420b976fb9e027765`** (main `b26e44f0d` auf `945304cd9`). Geprüft auf `f928c4b57` von Prüfer und Gegenprüfer, der eine Commit danach (zwei Textzeilen) von mir. Unverändertes aus `main` war kein Prüfgegenstand.

- **Handarbeit:** Aus `main` fehlt nichts; Schema, Prüfung und `platform` der Akten stehen vollständig in `src/shared/pull-request-record.ts`, gelesen wird weiter über `readYamlHead`. Projekt-Kit neu gebaut bytegleich. Lockfile und Ausnahmelisten kommen wörtlich aus `main`.
- **Vom Merge verursacht:** Der mitgelieferte Agent kannte die Seite „Azure DevOps“ nicht, `shown-view.test.ts` rot in de und en (P1). Behoben mit `3e8265055`, Test grün.
- **Erwartungen:** `pr-record-app.test.ts` (Fassung 7 lehnen beide Leser ab) und `pull-request-record.test.ts` (`platform` statt `github`) folgen aus `main`. Keine Erwartung verschwunden.
- **KIT-26 bleibt weg,** auch mit Fassung 4. KIT-27 ist nicht schlimmer.
- **Gelaufen:** 1285 Regeltests, 2126 Tests des Umbaus und die Tests zu Akten, Azure, Kit, `agent-api` und i18n, Typen node, scripts und E2E, `quality:static`. Auf `3e8265055`: 814 Tests zu Azure, Akten und i18n mit Git 2.56, darunter die 28 Fälle, die mit Git 2.43 rot sind. `collect`, `apply` und `InboxAgentWork.vue` liegen über kognitiv 15, bis `1fbc82dbc` dazukommt.
- **Nicht geprüft:** vue-tsc, echte Azure-DevOps-Organisation, Windows, macOS.

## Zwei Regeln des Art-Directors

1. **Eine Akte der Fassung 4 wird nie zurückgestuft oder überschrieben:** gilt für jede Akte in der Form, die Minimap schreibt, auch mit CRLF, Kommentar und einzelner Klammer. Gilt nicht für andere Schreibweisen (AKTE-2).
2. **Beim Speichern geht kein Feld verloren:** gilt nicht (AKTE-1, AKTE-3, KIT-27), auf `main` gleich.

## Befunde

| ID | Stufe | Owner | Verletzte Regel | Beleg | Vorschlag |
| --- | --- | --- | --- | --- | --- |
| AKTE-1 (in `main`) | P0 | improvement | Beim Speichern geht kein Feld verloren | `scripts/lib/pr-record.mjs`, `updateMeta`: `--set` und `--sync` verlieren `local_merged_at` und jedes unbekannte Feld; ein nur lokal gemergter PR gilt wieder als offen. Nachgestellt, auf `b26e44f0d` gleich | mit vorhandenen Feldern beginnen, nur Berechnetes setzen |
| AKTE-2 (in `main`) | P0 | improvement | Eine neuere Akte wird nie zurückgestuft oder überschrieben | `newerVersion`, `migrate`: bei `"schema_version": 4`, `schema_version : 4`, `0x4` benennt `--migrate` um und schreibt Fassung 3; `--sync` überschreibt auch bei BOM. Minimap schreibt diese Formen nie selbst. Nachgestellt | Fassung aus dem geparsten Kopf, `write` ersetzt nie eine unlesbare Datei |
| AZURE-1 (in `main`) | P1 | improvement | Eine fremde Datei hält den Hauptprozess nicht an | `src/main/azure-devops/backlog-file.ts:136` liest mit `parse`: 424 Zeichen 0,3 s, 624 Zeichen 2,1 s, `readYamlHead` 4 ms. Nachgestellt | `readYamlHead` mit `MAX_HEAD` |
| AKTE-3 (in `main`) | P2 | improvement | Beim Speichern geht kein Feld verloren | `azureBlock` ist `v.object`; heute schreibt niemand solche Felder. Nachgestellt | `v.looseObject`, `...before` |
| KIT-29 | P2 | improvement | Eine Meldung nennt den wahren Grund | Fassung 4 „unbekannte Fassung“, Fassung 7 „nicht gültig“, dazu „Keine Akten“; Dokumente des Kits nennen Azure DevOps nicht. Nachgestellt | eigener Grund, ein Satz in `docs/projekt-kit.md` |

Zur Stufe von AKTE-1 und AKTE-2: Beide Prüfer nannten P1 und ließen P0 offen. Nach der Stufenregel ist Datenverlust P0, wie bei KIT-26 und KIT-27.
