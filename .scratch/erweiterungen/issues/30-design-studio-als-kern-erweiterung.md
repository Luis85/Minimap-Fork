---
stage: backlog
---
# 30: Design-Studio als Kern-Erweiterung

**What to build:** Das Design-Studio (Studio-Seite, Browser-Tabs, Notizen, Übergaben, Prüftab und MCP-Server „studio“) wird eine abschaltbare Kern-Erweiterung. Seine Routen, Dienste und Behälter kommen aus der Liste statt aus `routeAll` und `compose.ts`. Abgespalten aus dem Review der Erweiterungs-Architektur vom 18. Dezember 2026 (Befund 8).

**Type:** task

**Blocked by:** 19, 22, 26

**Status:** ready-for-agent

Plan: [spec.md](../spec.md) (Q2, Q11, Q17, Q26), [Architektur](../specs/architektur.md) §3, `docs/howto/neue-kern-erweiterung.md`, Bereich `.scratch/design-studio/`.

## Entscheidungen

Vom Nutzer am 2026-12-18 abgenommen. Befunde am Code tragen Pfad und Zeile.

1. Befund am Code, was heute zum Studio gehört:
   - Routen in `src/main/ipc/routes/all.ts`: `routeBrowser` (Zeile 426), `routeStudio` (427-431), `routeStudioNotes` (432), `routeStudioHandoffs` (433-439), `routeStudioCheck` (440). Dazu die Felder `browser` und `studioTool` in `RouteDependencies` (Zeile 201-204).
   - Zusammenbau: `createAppStudio` in `src/main/app/compose.ts:143-144`, `src/main/app/studio-parts.ts`, `browser-sources.ts`, `studio-tool-parts.ts`.
   - fallow-Zonen `studio` und `browser` (`.fallowrc.main.jsonc:33, 69`).
   - Renderer: `components/studio/`, `components/browser/StudioView.vue`, Ribbon-Bereich `studio` (`src/renderer/src/frame/ribbon.ts:47`).
   Zusammen etwa 190 Dateien unter `src/` mit „studio“ oder „browser“ im Pfad.
2. Kopplung, die der Umzug lösen muss: Die Chat-Vorschau der nativen Sessions (`createChatPreview` aus `src/main/browser`, `src/main/app/native-lifecycle.ts:17, 29`) bekommt `guests` vom Studio (`compose.ts:144`). Die Vorschau gehört zu den Sessions (fester Kern, Q11). Sie bleibt im Kern, und das Studio nutzt sie, nicht umgekehrt. `createChatPreview` liegt aber in der Zone `browser`, die mit dem Studio umzieht.
   Wie kommt die Vorschau aus der Zone `browser`? **Entschieden (Nutzer, 2026-12-18):** (a) Sie zieht vorher aus `src/main/browser/` in eine eigene Zone des Kerns (etwa `chat-preview`), und die Gäste (`guests`) stellt der Kern; das Studio nutzt sie. Ein Ordner, der halb Kern und halb Erweiterung ist, hält die Probe „Entfernen“ nicht sauber; eine eigene Zone macht die Grenze prüfbar. Verworfen: (b) die Zone `browser` am selben Ort in Vorschau und Browser-Tabs teilen.
3. Gehören Interviews, Personas, Ideen und Recherche-Pool zum Studio? Sie liegen schon unter `src/main/studio/` (`interview-*.ts`, `persona-*.ts`, `ideation.ts`, `research-pool.ts`) und als Reiter in `components/studio/` (`StudioInterview.vue`, `StudioPersonas.vue`, `StudioIdeas.vue`, `StudioResearch.vue`). **Entschieden (Nutzer, 2026-12-18):** (b) eigene Kern-Erweiterung [31](31-studio-assistenten-als-kern-erweiterung.md) mit `uses: ['design-studio']`. Das Studio ist schon groß, und die Assistenten brauchen einen Agentenanbieter (`assistantProvider`). Verworfen: (a) Umzug in diesem Ticket; (c) eine Erweiterung ohne Studio, weil die Assistenten ohne Studio keinen Ort haben.
4. Ist das Studio standardmäßig an? Q11 nennt es weder als klar optional noch als festen Kern. **Entschieden (Nutzer, 2026-12-18):** an, abschaltbar. Ein anderer Standard ist eine Produktfrage.
5. Wie bekommt das Studio Reiter von anderen Erweiterungen (31: Interviews, Personas, Ideen, Recherche)? Heute bindet `StudioPanel.vue` sie fest ein (`StudioPanel.vue:22-23, 126`). **Entschieden (Nutzer, 2026-12-18):** (a) Das Studio bietet einen eigenen Behälter „Reiter des Studios“ an; eine Erweiterung mit `uses: ['design-studio']` trägt über den Dienst des Studios bei (Q22), und der Reiter endet mit ihr. Verworfen: (b) ein allgemeiner Behälter des Kerns für Reiter in Seiten von Erweiterungen (zu früh für einen Fall); (c) feste Reiter im Studio (ließe leere Reiter stehen).
6. Die ID ist `design-studio`. Kanäle, Befehls-IDs und Einstellungsschlüssel bleiben (Regel „Namen“ im Howto, `docs/breaking-changes.md`).

## Abnahmekriterien

- [ ] `design-studio` steht in den drei Listen der Kern-Erweiterungen und ist nach einer frischen Installation an (Entscheidung 4). `routeAll` und `compose.ts` nennen keine Route und keinen Dienst des Studios mehr. Prüfweg: Grep nach `routeStudio`, `routeBrowser`, `createAppStudio` und `studioTool` in `src/main/ipc/routes/all.ts` und `src/main/app/compose.ts` ohne Treffer.
- [ ] Die Chat-Vorschau liegt in einer eigenen Zone des Kerns, nicht mehr unter `src/main/browser/`, und die Gäste stellt der Kern (Entscheidung 2). Prüfweg: Grep nach `createChatPreview` unter `src/main/browser/` ohne Treffer; die neue Zone steht in `.fallowrc.main.jsonc`, und `npm run quality:change` ist ohne Befund.
- [ ] Die Chat-Vorschau der nativen Sessions läuft ohne Studio: Mit abgeschaltetem Studio öffnet sie wie vorher. Prüfweg: Unit-Test für `native-lifecycle` ohne Studio; E2E-Journey der Chat-Vorschau mit abgeschaltetem Studio.
- [ ] Abschalten ohne Neustart: Seite, Ribbon-Bereich, Browser-Tabs und MCP-Server „studio“ enden. Laufende Übergaben fragen vor dem Abschalten wie die Züge der Inbox (`runningWorkOf`). Prüfweg: Unit-Test mit `switchMainPlugins`; E2E-Journey „Studio aus und wieder an“.
- [ ] Sessions, die den Werkzeugsatz „studio“ hatten, bekommen nach dem Abschalten keinen neuen Grant; `--minimap-mcp-server=studio` antwortet mit einem Grund aus geschlossener Menge. Prüfweg: Unit-Test unter `tests/unit/main/adapters/`.
- [ ] Die Probe „Entfernen“ ([22](22-probe-entfernen-automatisiert.md)) ist für `design-studio` grün. Prüfweg: Befehl `npm run probe:remove -- design-studio`; CI-Job.
- [ ] Die Reiter des Studios folgen Entscheidung 5: Eine Probe-Erweiterung mit `uses: ['design-studio']` trägt einen Reiter bei, der mit ihr kommt und geht; ohne sie fehlt er, ohne Neustart. Prüfweg: Komponenten-Test von `StudioPanel.vue` mit Probe-Erweiterung an und aus.
- [ ] Startzeit der App mit Studio an ist nicht schlechter als vorher, und der Code des Studios lädt erst beim ersten Gebrauch (Q17): Median aus 5 Läufen der Zeile `start` im Protokoll (performance/03) vorher und nachher, höchstens +5 %. Werte im Kommentar.
- [ ] `assembly` erlaubt `studio` und `browser` nicht mehr direkt; der Code liegt in den Zonen der Erweiterung (`core-plugin-*/design-studio`) oder in Zonen, die nur sie importiert. Prüfweg: Grep nach `"studio"` und `"browser"` in der `allow`-Liste von `assembly` in `.fallowrc.main.jsonc` ohne Treffer; `npm run quality:change` ohne Befund.

## Comments
