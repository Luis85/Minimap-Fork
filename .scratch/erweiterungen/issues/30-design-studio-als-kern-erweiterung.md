---
stage: backlog
---
# 30: Design-Studio als Kern-Erweiterung

**What to build:** Das Design-Studio (Studio-Seite, Browser-Tabs, Notizen, Übergaben, Prüftab und MCP-Server „studio“) wird eine abschaltbare Kern-Erweiterung. Seine Routen, Dienste und Behälter kommen aus der Liste statt aus `routeAll` und `compose.ts`. Abgespalten aus dem Review der Erweiterungs-Architektur vom 18. Dezember 2026 (Befund 8).

**Type:** task

**Blocked by:** 19, 22, 26

**Status:** needs-triage

Plan: [spec.md](../spec.md) (Q2, Q11, Q17, Q26), [Architektur](../specs/architektur.md) §3, `docs/howto/neue-kern-erweiterung.md`, Bereich `.scratch/design-studio/`.

## Entscheidungen

Vorschläge aus dem Review vom 18. Dezember 2026, offen zur Abnahme durch den Nutzer; nichts davon ist schon entschieden. Befunde am Code tragen Pfad und Zeile.

1. Befund am Code, was heute zum Studio gehört:
   - Routen in `src/main/ipc/routes/all.ts`: `routeBrowser` (Zeile 426), `routeStudio` (427-431), `routeStudioNotes` (432), `routeStudioHandoffs` (433-439), `routeStudioCheck` (440). Dazu die Felder `browser` und `studioTool` in `RouteDependencies` (Zeile 201-204).
   - Zusammenbau: `createAppStudio` in `src/main/app/compose.ts:143-144`, `src/main/app/studio-parts.ts`, `browser-sources.ts`, `studio-tool-parts.ts`.
   - fallow-Zonen `studio` und `browser` (`.fallowrc.main.jsonc:33, 69`).
   - Renderer: `components/studio/`, `components/browser/StudioView.vue`, Ribbon-Bereich `studio` (`src/renderer/src/frame/ribbon.ts:47`).
   Zusammen etwa 190 Dateien unter `src/` mit „studio“ oder „browser“ im Pfad.
2. Kopplung, die der Umzug lösen muss: Die Chat-Vorschau der nativen Sessions (`createChatPreview` aus `src/main/browser`, `src/main/app/native-lifecycle.ts:17, 29`) bekommt `guests` vom Studio (`compose.ts:144`). Die Vorschau gehört zu den Sessions (fester Kern, Q11). Sie bleibt im Kern, und das Studio nutzt sie, nicht umgekehrt. Weil `createChatPreview` in der Zone `browser` liegt, die mit dem Studio umzieht, zieht die Vorschau vorher aus `src/main/browser/` in eine Zone des Kerns, oder die Zone teilt sich in Vorschau (Kern) und Browser-Tabs (Studio).
3. Frage: Gehören Interviews, Personas, Ideen und Recherche-Pool zum Studio? Sie liegen schon unter `src/main/studio/` (`interview-*.ts`, `persona-*.ts`, `ideation.ts`, `research-pool.ts`) und als Reiter in `components/studio/` (`StudioInterview.vue`, `StudioPersonas.vue`, `StudioIdeas.vue`, `StudioResearch.vue`).
   - (a) Sie ziehen mit dem Studio um, in dieses Ticket;
   - (b) eigene Kern-Erweiterung [31](31-studio-assistenten-als-kern-erweiterung.md) mit `uses: ['design-studio']`;
   - (c) eigene Kern-Erweiterung ohne Studio.
   Empfehlung: (b). Das Studio ist schon groß, und die Assistenten brauchen einen Agentenanbieter (`assistantProvider`). Ohne Studio haben sie keinen Ort, darum (c) nicht.
4. Frage: Ist das Studio standardmäßig an? Q11 nennt es weder als klar optional noch als festen Kern.
   Empfehlung: an. Abschaltbar ja, ein anderer Standard ist eine Produktfrage.
5. Die ID ist `design-studio`. Kanäle, Befehls-IDs und Einstellungsschlüssel bleiben (Regel „Namen“ im Howto, `docs/breaking-changes.md`).

## Abnahmekriterien

- [ ] `design-studio` steht in den drei Listen der Kern-Erweiterungen. `routeAll` und `compose.ts` nennen keine Route und keinen Dienst des Studios mehr. Prüfweg: Grep nach `routeStudio`, `routeBrowser`, `createAppStudio` und `studioTool` in `src/main/ipc/routes/all.ts` und `src/main/app/compose.ts` ohne Treffer.
- [ ] Die Chat-Vorschau der nativen Sessions läuft ohne Studio: Mit abgeschaltetem Studio öffnet sie wie vorher. Prüfweg: Unit-Test für `native-lifecycle` ohne Studio; E2E-Journey der Chat-Vorschau mit abgeschaltetem Studio.
- [ ] Abschalten ohne Neustart: Seite, Ribbon-Bereich, Browser-Tabs und MCP-Server „studio“ enden. Laufende Übergaben fragen vor dem Abschalten wie die Züge der Inbox (`runningWorkOf`). Prüfweg: Unit-Test mit `switchMainPlugins`; E2E-Journey „Studio aus und wieder an“.
- [ ] Sessions, die den Werkzeugsatz „studio“ hatten, bekommen nach dem Abschalten keinen neuen Grant; `--minimap-mcp-server=studio` antwortet mit einem Grund aus geschlossener Menge. Prüfweg: Unit-Test unter `tests/unit/main/adapters/`.
- [ ] Die Probe „Entfernen“ ([22](22-probe-entfernen-automatisiert.md)) ist für `design-studio` grün. Prüfweg: Befehl `npm run probe:remove -- design-studio`; CI-Job.
- [ ] Startzeit der App mit Studio an ist nicht schlechter als vorher; der Code des Studios lädt erst beim ersten Gebrauch (Q17). Prüfweg: Messung vorher/nachher über die Zeile `start` im Protokoll (performance/03), Werte im Kommentar.
- [ ] Die fallow-Zonen `studio` und `browser` sind Zonen der Erweiterung oder in ihr aufgegangen; `assembly` erlaubt sie nicht mehr direkt. Prüfweg: Grep in `.fallowrc.main.jsonc`; `npm run quality:change` ohne Befund.

## Comments
