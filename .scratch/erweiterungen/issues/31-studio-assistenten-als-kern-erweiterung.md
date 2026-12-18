---
stage: backlog
---
# 31: Assistenten des Studios als Kern-Erweiterung

**What to build:** Interviews, Personas, Ideen und Recherche-Pool werden eine abschaltbare Kern-Erweiterung, die das Design-Studio nutzt (`uses: ['design-studio']`). Ihre Routen kommen aus der Liste statt aus `routeAll`. Abgespalten aus dem Review der Erweiterungs-Architektur vom 18. Dezember 2026 (Befund 8).

**Type:** task

**Blocked by:** 30

**Status:** ready-for-agent

Plan: [spec.md](../spec.md) (Q2, Q11, Q17, Q22), [Architektur](../specs/architektur.md) §3, [30](30-design-studio-als-kern-erweiterung.md) (Entscheidung 3), `docs/howto/neue-kern-erweiterung.md`.

## Entscheidungen

Vom Nutzer am 2026-12-18 abgenommen. Befunde am Code tragen Pfad und Zeile.

1. Befund am Code: Die Assistenten sind kein eigener Bereich neben dem Studio, sondern Teil davon.
   - Haupt: `src/main/studio/interview-store.ts`, `interview-turn.ts`, `persona-*.ts`, `personas.ts`, `ideation.ts`, `research-pool.ts`.
   - Renderer: Reiter in `src/renderer/src/components/studio/` (`StudioInterview.vue`, `StudioPersonas.vue`, `StudioIdeas.vue`, `StudioResearch.vue`), Stores `interviews.ts`, `personas.ts`, `studio-ideas.ts`, `research-pool.ts`.
   - Routen in `src/main/ipc/routes/all.ts:360-363`: `routeInterviews`, `routeIdeation`, `routePersonas`, `routeResearchPool`. Die beiden ersten teilen `assistants` (Zeile 273: `assistantProvider`, Registry, Dateien, Dialog, Bereich, `lease`) mit `routeWorkflowAssistant` (Zeile 359).
   Darum wartet dieses Ticket, abweichend vom Schnitt des Reviews, auf 30; 19, 22 und 26 kommen über 30 mit. Die Reiter trägt es über den Behälter aus 30 (Entscheidung 5) bei.
2. Nimmt das Ticket den Workflow-Assistenten (`routeWorkflowAssistant`) mit? **Entschieden (Nutzer, 2026-12-18):** nein: Er bleibt im Kern und gehört ausdrücklich nicht zum Umfang dieses Tickets. Er lebt im Editor der Workflows (`src/renderer/src/components/workflows/assistant/WorkflowAssistant.vue`, Store `workflow-assistant.ts`), nicht im Studio; mit dem Studio abgeschaltet hätte er sonst keinen Grund zu fehlen. Der gemeinsame Teil `assistants` wird ein Dienst des Kerns, den beide nutzen. Ob er später eine eigene Kern-Erweiterung neben dem Workflow-Editor wird (c), ist offen und hat kein Ticket. Verworfen: (a) als Teil dieser Erweiterung.
3. Wie viele Erweiterungen sind es? **Entschieden (Nutzer, 2026-12-18):** (a) eine: „Assistenten des Studios“ (`studio-assistants`). Personas lesen Belege aus Interviews und Recherche (`PersonaSources.vue`, `persona-evidence.ts`); vier Erweiterungen hätten Abhängigkeiten im Kreis oder fast im Kreis. Verworfen: (b) je Reiter eine.
4. Kanäle, Befehls-IDs und Einstellungsschlüssel bleiben (Regel „Namen“ im Howto).

## Abnahmekriterien

- [ ] `studio-assistants` steht in den drei Listen mit `uses: ['design-studio']`; `routeAll` ruft `routeInterviews`, `routeIdeation`, `routePersonas` und `routeResearchPool` nicht mehr. Prüfweg: Grep in `src/main/ipc/routes/all.ts` ohne Treffer.
- [ ] Ist das Studio aus, steht `studio-assistants` als „braucht Design-Studio“; ihre Reiter fehlen, ohne Neustart. Prüfweg: Unit-Test mit `switchedOrder`; Komponenten-Test des Studio-Panels ohne die Reiter.
- [ ] Der Workflow-Assistent bleibt im Kern (Entscheidung 2): `routeAll` ruft weiter `routeWorkflowAssistant`, und `assistants` ist ein Dienst des Kerns, den der Workflow-Assistent und `studio-assistants` nutzen. Mit abgeschalteten Assistenten oder abgeschaltetem Studio läuft er wie vorher. Prüfweg: Grep nach `routeWorkflowAssistant` in `src/main/ipc/routes/all.ts` mit Treffer; die bestehenden Tests des Workflow-Assistenten ohne geänderte Erwartung grün.
- [ ] Laufende Züge eines Interviews fragen vor dem Abschalten (`runningWorkOf`) und enden danach. Prüfweg: Unit-Test.
- [ ] Die Probe „Entfernen“ ([22](22-probe-entfernen-automatisiert.md)) ist für `studio-assistants` grün und lässt Studio und Workflow-Assistent übersetzbar. Prüfweg: Befehl `npm run probe:remove -- studio-assistants`; CI-Job.
- [ ] `docs/howto/neue-kern-erweiterung.md` nennt die Erweiterung als Beispiel für `uses` auf eine andere Kern-Erweiterung. Prüfweg: Grep nach `studio-assistants` im Howto.

## Plan

Stand 2026-12-18, Planungs-Subagent, am Code geprüft (Stand vor 30). Geschrieben gegen den Baum **nach 30**; Zeilennummern des Tickets gelten vor 30, darum stehen hier Namen. Baut auf:
- 19: Haupt-Teil mit Kontext `{ api, own, closes, used, core }`, `core` = bisherige `parts`; Start beim ersten Gebrauch (`core-activation.ts`); Beiträge vor dem Start neutral (`running` 0); `mainPlugins`/`rendererPlugins` als Sätze nach `id`.
- 22: `scripts/quality/plugin-removal.json` (`files`, `except`), `scripts/lib/plugin-removal.mjs`, `npm run probe:remove -- <id>`, Lint `plugin-removal-list.test.ts` (keine Datei in zwei IDs).
- 26: Fähigkeiten; 30 nutzt sie für `check-tab` und `studio-tool`.
- 30 (Offen 2 (a) und 4 (a)):
  - Haupt-Dateien der Assistenten liegen in `src/main/studio-assistants/` (Zone `studio-assistants`, von `assembly` erlaubt), `STUDIO_FOLDER` in `src/shared/studio/folder.ts`.
  - Texte stehen unter dem Kern-Schlüssel `studioAssistants`.
  - Die vier Reiter stehen als `builtInTabs` (`StudioTab`: `id`, `entry`, `panel`, `stage`, `open`, `close`) im Renderer-Teil von `design-studio`.
  - `containers`/`offers`/`offersTo` sind im Host.
  - `navigatePluginPage(name)` und `sidebar.setArea(string)` prüfen zur Laufzeit.
  - Die Knöpfe „Interview“ in Titelzeile und Backlog hängen an `pluginPageRuns('studio')`.

### Befunde am Code, die den Plan tragen

- **Haupt.**
  - Die vier Routen (`routes/{interviews,ideation,personas,research-pool}.ts`) brauchen aus dem Kern nur `assistants` (`provider`, `registry`, `files`, `dialog`, `scopeOf`, `lease`), `appData`, `files` und `registry`.
  - `assistants` entsteht in `routeAll` erst *nach* `switchMainPlugins`. Ein Haupt-Teil bekommt es heute also nicht.
  - Vom Studio brauchen sie nichts: `uses` im Haupt-Teil bleibt leer, `uses: ['design-studio']` steht nur in den Daten (30, Befund „`uses` im Haupt-Teil zwingt keinen Import“).
- **Laufende Arbeit.**
  - Interviews: `jobs()` in `routes/interviews.ts` ist je Fenster (`WindowPart`); `running` zählt dort, `dispose` bricht ab.
  - Ideen: `createGrants()` in `routes/ideation.ts` mit `running: Set<Task>` je Freigabe, ebenfalls je Fenster.
  - Einen Zähler über alle Fenster gibt es nicht.
- **Fenster, Richtung Assistenten → Studio** (erlaubt, weil `uses`): `stores/studio-ideas.ts` importiert `useStudioStore` (`openFile`) des Studios und `useBrowserTabsStore` (Kern nach 30). `InterviewActorPicker.vue` und `InterviewDraft.vue` importieren `components/studio/studio-dialog.css` des Studios.
- **Fenster, Richtung Kern/Studio → Assistenten** (bricht die Probe für `studio-assistants`):
  - `StudioPanel.vue` und `StudioView.vue` lesen nach 30 nur noch `StudioTab`. Prüfen: `interviews.visible` in `StudioView.vue` (Bühne, Vergleich, Taste `studio-escape`, leerer Zustand) und der Knopf „Ideen“ der leeren Bühne. Deckt `StudioTab` sie nicht ab, ist das ein Befund an 30 (Risiken), kein Umbau hier.
  - `TitleBar.vue` und `FeatureBacklogHeader.vue` importieren auch nach 30 den Store `interviews` und lesen `t.studioAssistants…`. Kein Behälter passt (Offen 1).
  - `stores/browser-tabs.ts` löst 30 (`onStudioTab`).
- **Keine Beispieldaten** der vier Bereiche in `tests/unit/fake-api.ts` oder `tests/web/`; Fake nur `tests/fakes/studio-idea.ts`.
- **Kein Leser außerhalb** der Assistenten für die Verträge `interviews`, `ideation`, `personas`, `research-pool` (Grep). `AppData` (Port) bleibt Kern.

### Probe „Entfernen“ für `design-studio` ab 31 (Risiko aus 30, hier festgelegt)

Ohne Änderung bricht `npm run probe:remove -- design-studio` an zwei Stellen:
- Der Renderer-Teil von `studio-assistants` typisiert `offers['design-studio']` über `CorePlugins`; ohne `design-studio` in `corePlugins` übersetzt er nicht.
- `stores/studio-ideas.ts` importiert den Store `studio`.

`except` hilft nicht: Es heißt in 22 „Datei bleibt beim Kern“, nicht „Fehler geduldet“.

**Festlegung:** Die Probe entfernt mit einer Erweiterung auch jede Erweiterung der Liste, die sie über `uses` nutzt, transitiv. Das entspricht der Laufzeit: Ohne Studio steht `studio-assistants` als „braucht Design-Studio“ und startet nicht.
- Woher `uses`: aus den Daten `src/shared/plugins/<id>/index.ts`, gelesen mit der TypeScript-API wie `withoutPlugin` (Eigenschaft `uses` im Objekt an `definePlugin`, nur String-Literale). Ein `uses`, das kein Literal-Array ist, ergibt den Grund `uses-unreadable`. Keine Kopie in `plugin-removal.json`, also keine zweite Quelle.
- Die Ausgabe nennt die mitentfernten: `design-studio (mit: studio-assistants)`.
- Die Probe für `studio-assistants` allein bleibt der Beweis, dass Studio und Workflow-Assistent ohne sie übersetzen (Kriterium 5).

### Schnitt

| Teil | Wohin |
|---|---|
| `routes/{interviews,ideation,personas,research-pool}.ts` | `src/main/ipc/plugins/studio-assistants/` (wie Canvas: Routen im Teil) |
| `assistants` (Typ und Bau) | Kern: `src/main/ipc/routes/assistants.ts` (`interface Assistants`, `assistantsOf(parts)`); `routeAll` baut es **vor** `switchMainPlugins` und gibt es in `pluginParts` |
| `src/main/studio-assistants/**` (aus 30) | bleibt; Zone `studio-assistants` erlaubt nur noch der Haupt-Teil |
| Verträge `interviews`, `ideation`, `personas`, `researchPool` | aus `contract/index.ts` in `contract` der Daten; Dateien bleiben unter `src/shared/contract/` |
| Katalog `studioAssistants` | aus `i18n/{de,en}/index.ts` in `messages` der Daten |
| Komponenten der Assistenten (`Interview*`, `Persona*`, `Research*`, `StudioIdea*`, `Studio{Interview,Personas,Ideas,Research}`, `FeedbackTransfer`, `studio-ideas.css`, `studio-interview.css`) | `components/studio-assistants/` |
| Stores `interviews`, `personas`, `research-pool`, `studio-ideas`; `renderer/src/studio/interview.ts` | `stores/studio-assistants/`, `renderer/src/studio-assistants/interview.ts` |
| `studio-dialog.css` (von beiden genutzt) | in den Kern (`src/renderer/src/styles/`), keine Kopie (fallow meldet Duplikate) |
| `builtInTabs` (30) | wörtlich nach `offers['design-studio'].tabs` im Renderer-Teil von `studio-assistants` |

Die Umzüge in eigene Ordner halten die Muster in `plugin-removal.json` schlicht. Sonst träfe `components/studio/**` bzw. `stores/studio*` von `design-studio` die Dateien der Assistenten (zwei IDs).

### Dateien

Neu:
- `src/shared/plugins/studio-assistants/index.ts`: Daten mit `id: 'studio-assistants'`, `title` (eigener Katalog), `uses: ['design-studio']`, `contract` (vier Bereiche), `messages`, `settings: {}`, `menuCommands: {}`, `pages: {}`.
- `src/main/ipc/plugins/studio-assistants/index.ts`, `interviews.ts`, `ideation.ts`, `personas.ts`, `research-pool.ts`, `turns.ts` (Zähler laufender Züge über alle Fenster).
- `src/main/ipc/routes/assistants.ts`.
- `src/renderer/src/plugins/studio-assistants/index.ts`, `tabs.ts` (aus `builtInTabs`), dazu die Beiträge nach Offen 1.
- `components/studio-assistants/InterviewOpenButton.vue` (Offen 1 (a)).
- Katalog: `studioAssistants.closing(count)` und `studioAssistants.title` in `src/shared/i18n/{de,en}/` (Dateien aus 30).
- Tests siehe unten.

Geändert:
- **Listen:** `src/shared/plugins/index.ts`, `src/main/ipc/plugins/index.ts`, `src/renderer/src/plugins/index.ts`, je ein Eintrag nach `design-studio`.
- **Haupt:**
  - `src/main/ipc/routes/all.ts`: vier Importe und Aufrufe weg; `assistants` vor `switchMainPlugins`, in `pluginParts`.
  - `routes/workflow-assistant.ts`: `Parts` = `Assistants`.
- **Shared:** `src/shared/contract/index.ts` (vier Bereiche weg), `src/shared/i18n/{de,en}/index.ts` (`studioAssistants` weg).
- **Renderer:**
  - `plugins/design-studio/tabs.ts`: `builtInTabs` leer oder weg.
  - `components/frame/TitleBar.vue`, `components/workflow/FeatureBacklogHeader.vue` (Offen 1).
  - `plugins/define.ts`, `frame/plugin-slots.ts`, `stores/plugin-slots.ts`: neue Behälter (Offen 1 (a)).
  - Importpfade der verschobenen Dateien.
- **Probe und Zonen:**
  - `scripts/lib/plugin-removal.mjs` (+ `.d.mts`): `usesOf(text)`, `withUsers(id, lists)`.
  - `scripts/lib/plugin-removal-run.mjs`: entfernt die Hülle.
  - `scripts/quality/plugin-removal.mjs`: Ausgabe „mit: …“.
  - `scripts/quality/plugin-removal.json`: Eintrag `studio-assistants`; Muster von `design-studio` ohne die Assistenten.
  - `fixtures/erweiterungen/entfernen-probe/`: dritte Probe `nutzer` mit `uses: ['probe']`, die Daten von `probe` typisiert liest.
  - `.fallowrc.main.jsonc`: neue Zone `studio-assistants-plugin` (`src/main/ipc/plugins/studio-assistants/**`) vor `assembly`; `allow` aus den echten Importen (erwartet `studio-assistants`, `providers`, `terminal`, `page`, `host`, `plugin-host` aus 30). `assembly` erlaubt sie statt `studio-assistants`.
- **Tests:** verschobene Tests mirroren (siehe unten); `tests/fakes/studio-idea.ts` bleibt, steht in `files`.

Gelöscht: `src/main/ipc/routes/{interviews,ideation,personas,research-pool}.ts` (verschoben).

### Schritte

Jede Phase endet grün (drei Typprüfungen, gezielte Tests) und ist ein eigener Commit.

1. **Kern-Dienst `assistants`** (Kriterium 3).
   - `routes/assistants.ts` mit `Assistants` und `assistantsOf`.
   - `routeAll` baut es vor `switchMainPlugins`, gibt es in `pluginParts` (`core.assistants` nach 19) und an `routeWorkflowAssistant`.
   - Die Tests des Workflow-Assistenten bleiben unverändert.
2. **Umzug in eigene Ordner** (Vorarbeit Kriterium 5): Komponenten, Stores, `studio/interview.ts`, `studio-dialog.css` in den Kern. Nur Pfade, kein Verhalten.
3. **Daten und Haupt-Teil** (Kriterien 1, 4).
   - Daten wie oben; `contract/index.ts` und Katalog-Index ohne die Assistenten.
   - Haupt-Teil:
     - `routes(router, context, own)` meldet die vier Bereiche mit `core.assistants`, `core.appData`, `core.files`, `core.registry` an.
     - `provides` baut `turns`: Jeder Interview-Zug und jede laufende Teilaufgabe der Ideen trägt sich ein und aus. `own` bricht beim Abschalten alle ab.
     - `contributes.running = () => turns.count()`, `closing(count) = messages().studioAssistants.closing(count)`.
   - Vor dem ersten Gebrauch `running` 0 (19).
   - `all.ts` ohne die vier Routen.
4. **Renderer-Teil und Reiter** (Kriterium 2).
   - `offers: { 'design-studio': { tabs } }` mit den Einträgen aus `builtInTabs`, wörtlich. Das Studio liest `offersTo('design-studio', 'tabs')`.
   - Geht `studio-assistants` aus, schließt das Studio offene Reiter mit `close()` (30).
5. **Titelzeile und Backlog** (Kriterien 2, 5; Offen 1): nach der Wahl. Bei (a) zwei Behälter des Kerns, `titleBarItems` und `backlogActions` (Komponenten, wie `statusItems`). `InterviewOpenButton.vue` trägt bei, Kern-Komponenten ohne Import der Assistenten.
6. **Probe** (Kriterium 5, Risiko aus 30).
   - `usesOf`, transitive Hülle, Ausgabe; Fixture `nutzer`.
   - `plugin-removal.json`: Eintrag `studio-assistants`:
     - `files`: die drei Ordner, `src/main/studio-assistants/**`, die vier Verträge, Katalogdateien `studioAssistants`, `components/studio-assistants/**`, `stores/studio-assistants/**`, `renderer/src/studio-assistants/**`, `tests/fakes/studio-idea.ts`, eigene Tests.
     - Muster von `design-studio` nachziehen.
   - `npm run probe:remove -- studio-assistants` und `-- design-studio` von Hand, bis grün.
7. **Zonen**: `.fallowrc.main.jsonc` wie oben; `npm run quality:change`.
8. **Doku**, siehe unten.

### Tests

| Datei | Projekt | Was |
|---|---|---|
| `tests/unit/shared/plugins/studio-assistants.test.ts` (neu) | node | Kriterien 1, 2: in `corePlugins` nach `design-studio`, `uses` = `['design-studio']`; alte Kanäle (`interviews.*`, `ideation.*`, `personas.*`, `research-pool.*`); `switchedOrder(corePlugins, ['design-studio'])` → `studio-assistants` mit `needs: ['design-studio']`; nach frischem Lesen der Einstellungen an |
| `tests/unit/main/ipc/plugins/studio-assistants/{interviews,ideation,personas,research-pool}.test.ts` | node | verschoben aus `tests/unit/main/ipc/routes/`, Erwartungen gleich |
| `tests/unit/main/ipc/plugins/studio-assistants.test.ts` (neu) | node | Kriterium 4 mit `startSwitched`: Vor dem ersten Gebrauch `running` 0; ein laufender Interview-Zug (Fake-Provider mit offenem Promise) → `runningWorkOf('studio-assistants')` gibt den Text `closing(1)`; Abschalten → das Signal des Zugs ist abgebrochen, die Antwort `cancelled`, `running` 0. Dasselbe für eine laufende Teilaufgabe der Ideen. |
| `tests/unit/main/ipc/routes/workflow-assistant.test.ts` | node | unverändert grün (Kriterium 3) |
| `tests/unit/main/ipc/routes/all-routes.ts` und die Tests darauf, `coverage.test.ts`, `tests/unit/main/app/compose*.test.ts` | node | grün; dazu ein Fall: mit `disabledPlugins: ['design-studio']` bzw. `['studio-assistants']` antwortet `workflowAssistant.ask` wie vorher (Kriterium 3) |
| `tests/unit/renderer/src/plugins/studio-assistants.node.test.ts` (neu) | renderer-node | `offers['design-studio'].tabs` mit eindeutigen `id`; Komponenten mit `load` (nicht im Einstiegs-Chunk) |
| `tests/unit/renderer/src/components/studio/StudioPanel.test.ts` | dom | Kriterium 2: mit `studio-assistants` an die Einträge Interview, Ideen, Recherche; nach `setEnabled('studio-assistants', false)` ohne sie, ohne Neustart; ein offener Reiter schließt |
| `tests/unit/renderer/src/components/studio-assistants/*.test.ts` | dom | verschoben aus `components/studio/` (`StudioInterview`, `StudioIdeas`, `StudioPersonas`, `StudioResearch`), mit `mountWithApp` und gefülltem `plugin-slots` |
| `tests/unit/renderer/src/components/frame/TitleBar*.test.ts`, `components/workflow/FeatureBacklogHeader*.test.ts` | dom | Knopf „Interview“ nur, solange `studio-assistants` läuft (Offen 1) |
| `tests/unit/scripts/plugin-removal.test.ts` | node | `usesOf` auf den echten Daten = `corePlugins[].uses` je ID; Fixture: `id: 'probe'` entfernt `nutzer` mit und ist grün, ohne Hülle wäre `nutzer` fremd; `uses-unreadable` |
| `tests/lint/plugin-removal-list.test.ts` | lint | grün mit beiden Einträgen; keine Datei in zwei IDs |
| `tests/lint/zone-der-erweiterungen.test.ts`, `feste-texte.test.ts`, `richtungen.test.ts` | lint | neue Zone, Texte nur im Katalog |

Keine neue E2E-Journey; kein Kriterium verlangt sie. Job 17 (`17-produkte-im-studio-entwickeln`) läuft als Nachweis, dass Interviews, Ideen, Recherche und Personas wie vorher gehen.

### Prüfbefehle für den Umsetzer

- Typprüfungen (wie 30):
  - `npx tsc --noEmit --incremental --tsBuildInfoFile .tsbuildinfo/node.tsbuildinfo -p tsconfig.node.json`
  - `node --max-old-space-size=4096 node_modules/vue-tsc/bin/vue-tsc.js --noEmit --incremental --tsBuildInfoFile .tsbuildinfo/web.tsbuildinfo -p tsconfig.web.json`
  - `npx tsc --noEmit --incremental --tsBuildInfoFile .tsbuildinfo/e2e.tsbuildinfo -p tests/e2e/tsconfig.e2e.json`
  - `npx tsc --noEmit -p tsconfig.scripts.json` (Probe-Skript, `checkJs`)
- Tests:
  - `npx vitest run --project node tests/unit/main/ipc tests/unit/main/app tests/unit/main/studio-assistants tests/unit/shared/plugins tests/unit/scripts/plugin-removal.test.ts`
  - `npx vitest run --project renderer-node tests/unit/renderer/src/plugins tests/unit/renderer/src/stores`
  - `npx vitest run --project dom tests/unit/renderer/src/components/studio tests/unit/renderer/src/components/studio-assistants tests/unit/renderer/src/components/frame tests/unit/renderer/src/components/workflow`
- Lint: `npx vitest run --project lint tests/lint/zone-der-erweiterungen.test.ts tests/lint/plugin-removal-list.test.ts tests/lint/feste-texte.test.ts tests/lint/richtungen.test.ts`, `npx oxlint`, `npm run quality:change`.
- Greps der Kriterien:
  - `routeInterviews|routeIdeation|routePersonas|routeResearchPool` in `src/main/ipc/routes/all.ts` (leer);
  - `routeWorkflowAssistant` dort (Treffer);
  - `studio-assistants` in `docs/howto/neue-kern-erweiterung.md` (Treffer).
- `npm run probe:remove -- studio-assistants`, dann `-- design-studio`, nacheinander, allein auf dem Rechner (Ausgabe in den Kommentar).
- E2E: `npm run build:e2e`, dann `node tests/e2e/run.mjs --files=17`.
- `npm run live`: Assistenten aus und an (Reiter, Knöpfe in Titelzeile und Backlog), Studio aus (Assistenten „braucht Design-Studio“), Workflow-Assistent mit beiden aus.

### Doku

- `docs/breaking-changes.md`, §Erweiterungs-API, Skizze:
  > **Assistenten des Studios als Kern-Erweiterung** (erweiterungen/31, Stand <Datum>):
  > - Interviews, Personas, Ideen und Recherche-Pool sind die Kern-Erweiterung `studio-assistants` mit `uses: ['design-studio']`, an nach der Vorgabe, abschaltbar. Ohne Studio steht sie als „braucht Design-Studio“.
  > - Kanäle (`interviews.*`, `ideation.*`, `personas.*`, `research-pool.*`), Dateien unter `APP_FILES` und die Formate unter `.minimap/studio/` bleiben.
  > - Der Workflow-Assistent bleibt Kern. `assistants` ist ein Dienst des Kerns für ihn und für die Erweiterung.
  > - Neu im Host (nach Offen 1): Behälter `titleBarItems` und `backlogActions`.
  > - Die Probe „Entfernen“ nimmt die Nutzer (`uses`) mit heraus.
  > - Weg für bestehende Erweiterungen: keiner.
- `docs/howto/neue-kern-erweiterung.md`:
  - Unter `uses`: Beispiel `studio-assistants` → `design-studio`, Beitrag über `offers` an einen Behälter des genutzten Teils, ohne Import seines Haupt-Teils.
  - §Probe: „entfernt auch die Erweiterungen, die sie über `uses` nutzen“.
  - Behälter nach Offen 1 in die Liste der Renderer-Behälter.
- `docs/architecture.md`: Pfade der Routen von Ideen und Recherche (Zeilen 190-198, nach 30 `src/main/studio-assistants/`) um den Haupt-Teil `src/main/ipc/plugins/studio-assistants/` ergänzen.
- `.scratch/erweiterungen/specs/architektur.md` §3: Zeile „Assistenten des Studios → Liste, `uses: ['design-studio']`; Workflow-Assistent bleibt Kern“; letzte Zeile (Probe): „… mit den Nutzern aus `uses`“.
- `docs/erweiterungs-api.md`: kein Eintrag (nur Kern; Behälter vorerst nicht für Nutzer).
- `GLOSSARY.md`, **Studio**: Satz „Interviews, Personas, Ideen und Recherche-Pool sind die Kern-Erweiterung `studio-assistants`, die das Studio nutzt.“

### Gemeinsame Dateien

- **Angefasst:**
  - `src/main/ipc/routes/all.ts` (vier Routen weg, `assistants` vor die Erweiterungen);
  - die drei Listen (je ein Eintrag);
  - `src/renderer/src/frame/plugin-slots.ts` nur bei Offen 1 (a).
- **Nicht angefasst:** `compose.ts` (`assistantProvider` kommt schon in `parts`), `src/main/ipc/plugins/contributions.ts` (`running`/`closing` gibt es).
- **Weiter geteilt:**
  - `.fallowrc.main.jsonc`, `plugin-removal.json` und `scripts/lib/plugin-removal*.mjs` mit 22, 27, 30, 32;
  - `renderer/src/plugins/define.ts` und `stores/plugin-slots.ts` mit 29, 30;
  - `contract/index.ts`, `i18n/*/index.ts` mit 30, 32;
  - Doku mit allen.

### Risiken

- **`StudioTab` reicht vielleicht nicht:** Knopf „Ideen“ der leeren Bühne, `studio-escape` und der Vergleich unter offenem Interview (`StudioView.vue`) müssen nach 30 über `StudioTab` laufen. Fehlt das in 30, bricht hier die Probe. Dann nachziehen in 30s Behälter (etwa `stageEntry`) als Befund im Kommentar, nicht still umbauen.
- **Dauer der Probe:** `design-studio` entfernt nun zwei Erweiterungen. Der Lauf wird kaum länger (Typprüfung), die Aussage aber schwächer; die Einzelprobe von `studio-assistants` gleicht das aus.
- **Umzug in Ordner:** viele Pfade in Tests, Clickdummies (`.scratch/design-studio/prototype/`) und E2E-Selektoren; Selektoren (`data-ideate-*`, `data-idea-open`) bleiben.
- **`studio-ideas` hängt am Store des Studios:** erlaubt durch `uses` und die Hülle der Probe, aber ohne Lint-Regel. Eine spätere Regel „Renderer-Dateien einer Erweiterung importieren nur aus `uses`“ wäre ein eigenes Ticket.
- **Zähler über Fenster:** Schließt ein Fenster, enden seine Züge schon heute (`WindowPart`); `turns` muss sich dabei austragen, sonst bleibt `running` > 0.

### Offen (Nutzer)

1. **Knöpfe „Interview“ in Titelzeile und Feature Backlog** (Kern, importieren nach 30 den Store `interviews`).
   - (a) Zwei Behälter des Kerns, `titleBarItems` (Titelzeile, vor der Suche) und `backlogActions` (Kopf des Feature Backlogs), Komponenten wie `statusItems`. `studio-assistants` trägt den Knopf bei; geht sie aus, fehlt er.
   - (b) Renderer-Fähigkeit `interview-start` (26, ein Anbieter, `open()`); die Knöpfe und ihr Text bleiben im Kern und erscheinen nur mit Anbieter.
   - (c) Die Knöpfe entfallen, der Einstieg steht nur noch im Studio.
   - **Empfehlung (a).** Der Kern kennt dann weder Interview noch Text, und die Behälter taugen später für Nutzer-Erweiterungen (29). (b) holt ein Studio-Wort in den Kern; (c) ist eine Produktänderung.

### Abweichungen vom Ticket

- **Kriterium 4:** Neben den Zügen der Interviews zählen auch laufende Teilaufgaben der Ideen (Agentenzug, endet ebenso beim Abschalten).
- **Kriterium 5:** Die Probe aus 22 bekommt die transitive Hülle über `uses`, damit auch `design-studio` (Kriterium 6 von 30) ab hier grün bleibt.
- **Neu, im Ticket nicht genannt:**
  - Umzug der Komponenten und Stores in eigene Ordner;
  - `studio-dialog.css` in den Kern;
  - Kern-Datei `routes/assistants.ts`;
  - nach Offen 1 zwei neue Behälter.

## Comments
