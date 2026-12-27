---
stage: verify
---

# 120: Kern-Einstellungen ohne Rechte als Definitionen, mit dem Umzug der alten Schlüssel

**What to build:** Die 22 Einstellungen des Kerns aus `CORE_SETTINGS`, die keine Rechte tragen, werden Definitionen der Schicht. Das Ticket baut den Umzug, der alte Schlüssel einmal vorwärts in den Namensraum ihres Besitzers bringt; die Folgetickets hängen ihre Schlüssel als Schritte an.

**Type:** task

**Blocked by:** 118, 116

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 7 · Entscheidungen 82, 106, 131

**Anforderungen:** A14, A15, A28

Zeilen der Einordnung (22 von 67): `markdownSelection`, `markdownLinkPreview`, `markdownShortCode`, `markdownDoubleClick`, `markdownHistory`, `markdownReader`, `autoSave`, `language`, `ribbonExpanded`, `ribbonOrder`, `ribbonHidden`, `defaultProvider`, `preferredSessionKind`, `providerActions`, `claudeSafeMode`, `setupAutoOffer`, `contextThresholds`, `closeButton`, `mcpEndpointPort`, `ollamaPort`, `ollamaModel`, `ollamaContexts`. Tabelle: [Einordnung der Profildateien](../../architecture/research/einordnung/d-profildateien.md). `defaultProvider` und `preferredSessionKind` bleiben zwei Definitionen; ob sie im Standardziel der Anbieter aufgehen, ist nicht entschieden (Frage 15 der Einordnung). Die übrigen Schlüssel von `settings.json`: 133 (9 mit Rechten), 136 (`ollamaFolderModels`), 134 und 135 (27 Schlüssel, die keine Einstellung sind), erweiterungen/94 (4 der Kern-Erweiterungen).

## Abnahmekriterien

- [x] Jeder der 22 Schlüssel aus dem Hinweis hat eine Definition mit Geltung `app` und mit Art, Vorgabe und Grenzen aus `CORE_SETTINGS`.
  - Prüfung: standard · Test gegen Tabelle A der Einordnung · manual
  - Beleg: test · `tests/unit/shared/setting-definitions/core.test.ts`: Schlüssel und Geltung gegen Tabelle A, je Schlüssel Art, Vorgabe und Grenzwerte gegen `CORE_SETTINGS`, bestanden · 4ea8f79ec
- [x] Der Umzug läuft einmal, mit Sicherung der alten Datei; ein zweiter Lauf ändert nichts, und ein Abbruch mittendrin lässt die alte Datei gültig (A28).
  - Prüfung: critical · Test mit Profilen alter Form unter `fixtures/` und einem Abbruch · manual
  - Beleg: test · `tests/unit/main/settings/moves.test.ts`: „lässt die alte Datei unverändert und legt eine Kopie daneben“, „zieht einmal um“, „gilt nach einem Abbruch … weiter“ beim Sichern und beim Schreiben, mit `fixtures/app-settings/settings-core-before-move.json`, bestanden · 4ea8f79ec
- [x] Kein Wert geht verloren: Jeder Schlüssel des alten Profils hat danach denselben Wert unter seinem neuen Namen.
  - Prüfung: critical · Test vergleicht vor und nach dem Umzug · manual
  - Beleg: test · `tests/unit/main/settings/moves.test.ts`: „behält jeden Wert, unter altem Namen im Fenster und unter neuem in der Datei“, vor und nach dem Umzug, bestanden · 4ea8f79ec
  - Beleg: test · `tests/unit/main/app/compose-routen.test.ts`: „zieht ein altes Profil um; das Fenster liest und setzt wie bisher“, durch den Zusammenbau, bestanden · 4ea8f79ec
- [x] Der Umzug besteht aus Schritten je Gruppe von Schlüsseln, jeder mit eigener Fassung; ein Folgeticket fügt einen Schritt hinzu, ohne einen gelaufenen zu ändern.
  - Prüfung: standard · Test: Ein Profil alter Form durchläuft zwei Schritte nacheinander und jeden einzeln · manual
  - Beleg: test · `tests/unit/main/settings/moves.test.ts`: „Schritte“, zwei nacheinander und jeder für sich, bestanden · 4ea8f79ec
- [x] Der Umzug schreibt über eine eigene, benannte Methode der Schicht (E325), nicht über `set`: Sie schreibt nur, wenn der neue Wert fehlt und die Datei lesbar ist und keine kaputte ersetzt (`$replaced`), geprüft unter derselben Sperre wie das Schreiben.
  - Prüfung: critical · Test je Fall: Wert fehlt, Wert steht schon da, Datei unlesbar, Datei ersetzt eine kaputte; Test mit zwei Schreibern zugleich · manual
  - Beleg: test · `tests/unit/main/settings/moves.test.ts`: „Der Weg der Schicht (E325)“, je Fall einer, bestanden · 4ea8f79ec
  - Beleg: test · `tests/unit/main/settings/layer.two-processes.test.ts`: „Umzug: Zwei Prozesse zugleich ziehen einmal um …“, mit zwei echten Prozessen, bestanden · 4ea8f79ec

## Comments

- 2026-12-27, Umsetzung: Definitionen in `src/shared/setting-definitions/core.ts`; Schritte und Lauf des Umzugs in `src/main/settings/moves.ts`, `move` in der Schicht, `$moved` in `setting-values.json`. Die App öffnet die Einstellungen über `openSettings` (`src/main/settings/open.ts`), auch `minimap autopilot`. Rezept: `docs/howto/gespeicherte-einstellung.md`, „Umzug alter Schlüssel“.
- Fenster, Menüs und Fachmodule nehmen weiter `createSettings` mit den alten Namen; `src/main/settings/layered-store.ts` leitet die 22 in die Schicht. Neu: Setzt jemand durch eine andere Tür der Schicht (122), erfahren es Fenster und Menüs. Ändert der Nutzer eine der 22, kommt jetzt `setting.changed`, auch für Workflows und das Journal der Ereignisse.
- **Grenze, ältere App-Fassung am selben Profil:** Sie startet und verliert nichts, zeigt für die 22 aber die Werte von vor dem Umzug, denn `settings.json` bleibt stehen. Was sie daran ändert, übernimmt die neuere Fassung nicht. Steht in `docs/breaking-changes.md`.
- Grenze: Wer die 22 von Hand oder per Skript in `settings.json` ändert, erreicht damit nur ein Profil, das noch nicht umgezogen ist. Neue Profile aus den Skripten für Rauchtest und `npm run live` ziehen beim ersten Start um. `writeSettingsFile` der E2E schreibt darum in beide Dateien, und die Stufe „sprache“ liest `setting-values.json`.
- Auslegung: Der Umzug bringt den Wert, wie er in der Datei steht, auch einen ungültigen; geprüft wird er beim Lesen. So geht nichts verloren, und bei Werten mit Rechten (133 bis 140) bleibt Ungültiges ungültig, statt auf die Vorgabe zu fallen. Nur wo die Schicht einen Wert anders läse als bisher die App, kommt der bisher geltende, etwa die ersten drei von vier Schwellen.
- Auslegung: Lässt sich ein Schritt nicht schreiben, gelten die alten Werte für diesen Lauf aus dem Speicher, und der nächste Start versucht es wieder. Ohne `settings.json` läuft nichts, und es entsteht keine Datei.
- Abweichungen der Schicht von `CORE_SETTINGS`: Ein unbekannter Platz in `providerActions` kostet nur sich selbst, bisher die ganze Einstellung; aus `contextThresholds` fällt ein einzelner fremder Eintrag. Ein Name in `ollamaModel` oder in `ollamaContexts` mit Zeilenumbruch gilt nicht mehr; kein Modell heißt so, und die alte Datei behält ihn.
- `CORE_SETTINGS` behält die 22 Einträge für den Vertrag der Fenster; dass Definition und Eintrag gleich bleiben, prüft `core.test.ts`. Neuer Text im Katalog: `files.reader.fontSize`, im Fenster noch nirgends zu sehen.
- Für die Folgetickets: `MOVES` kennt nur Quellen in `settings.json` und Ziele für alle Ordner. Werte je Ordner, aus anderen Dateien und mit Umrechnung (`disabledPlugins`) brauchen eine Erweiterung. `createSettings` setzt Schlüssel mit Rechten nicht (`not-allowed`); 133 braucht dafür einen Weg mit dem Aufrufer `owner`.
- **Frage:** Die Kopie `settings-before-1.json` enthält die ganze alte Datei, also auch Klartext-Geheimnisse aus `ollamaMcpServers[].env`. Ziehen die in den Schlüsselbund, bleiben sie dort und in `settings.json` lesbar. Empfehlung: Das Ticket, das sie umzieht (123, 133), entfernt sie nach dem gelungenen Umzug aus `settings.json` und allen Kopien; bis dahin liegt nichts offen, was es nicht schon war.
- Nicht geprüft: die laufende App, E2E (geändert, nicht gelaufen), Bau, CI, Windows und macOS. `npm run typecheck` bestanden; `quality:change` gegen den Stand davor ohne neuen Befund außer einem CRAP-Wert aus geschätzter Coverage im Fake `setting-values.ts`. Lokal rot nur `git-panel-native` und `package-sources`, beides wegen dieses Containers; `agent-lock.real-git` scheiterte einmal unter Last und lief allein durch.
- 2026-12-27, nach dem Bericht zu `2bff065529`:
  - **P2, Klartext in der Kopie:** `settings-before-1.json` enthielt die ganze alte Datei, also auch die Schlüssel aus `ollamaMcpServers[].env`, und blieb nach dem Entfernen des Servers liegen (gegen E134). Die Kopie enthält jetzt nur die Schlüssel ihres Schritts. Die Frage oben zur Kopie ist damit erledigt; `settings.json` selbst räumt 133 auf.
  - **Kein Schritt nimmt ein Geheimnis:** `MOVES` weist ein Ziel der Art `secret` schon beim Übersetzen ab, und der Umzug ließe den Wert liegen, statt ihn im Klartext zu schreiben.
  - **Protokoll:** Eine Datei, die eine kaputte ersetzt, steht nicht mehr bei jedem Start als Fehler im Protokoll, sondern als Hinweis.
  - **Grenze:** Wer mit einem Zwischenstand vor dieser Behebung schon umgezogen ist, hat die volle Kopie noch. 133 entfernt den Klartext auch daraus.
