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

## Plan

Stand 2026-12-18, Planungs-Subagent, am Code geprüft. Baut auf diesen Plänen auf:
- 19: Haupt-Teil mit Kontext `{ api, own, closes, used, core }`, Start beim ersten Gebrauch (`core-activation.ts`), `mainPlugins` und `rendererPlugins` als Sätze nach `id`, `opens` statt Fabriken, Messweg Startzeit;
- 22: `scripts/quality/plugin-removal.json`, `npm run probe:remove`;
- 26: Fähigkeiten (`src/shared/capabilities/`, `createCapabilities`, Store `capabilities`), `ticketHints` mit `TicketRef`;
- 34: `startSwitched`;
- 32 (vorher umgesetzt, Plan noch offen): `pluginSwitches`. Das Studio ist an, wenn die Daten keine andere Vorgabe nennen, und braucht darum kein eigenes Feld.

### Befunde am Code, die den Plan tragen

- **Die Chat-Vorschau braucht fast den ganzen Ordner `src/main/browser/`, nicht nur `createChatPreview`.**
  - `chat-preview.ts:115` baut `previewGuests` (`preview-guests.ts:112`), und das baut `createBrowserStudio` (`studio.ts`) mit `check-run`, `captures`, `marking` und `sources`.
  - Ohne `shared` läuft `createChatPreview` schon heute mit eigenen Gästen nur für Chats (`chat-preview.ts:116`, ohne `registered`).
  - Studio-eigen sind nur drei Dinge: `registered` (Quellen der Prototypen, dauerhafte Aufnahmen), die gemerkten Tabs (`studio.ts:396-409`, `APP_FILES.browserTabs`) und die Tabs der Art `studio`.
  - Im Fenster nutzt `NativePreview.vue` `GuestSurface`, `GuestProblem`, `BrowserNavBar` und `BrowserModeBar`, die Stores `browser-tabs` und `browser-marking` sowie die Kanäle `browser.capture|reportBounds|freeze|hide|thaw` (`use-guest-*.ts`, `stores/native-preview.ts:35`). Der Bereich `browser.*` und `routeBrowser` bleiben darum Kern (siehe Abweichungen).
- **Weitere Kanten vom Kern zum Studio:**
  - `sessionActions(…, { wake: studioTool.wake })` (`compose.ts:266`); `studioTool.start` in `sessions/new-session.ts:387`; die Inbox nimmt `parts.studioTool.wake` (`ipc/plugins/inbox/index.ts:68, 142`).
  - Die Wächter `guardEveryPage`/`guardPreviewFrames` mit `browser.isGuest` (`compose.ts:400-402`). Das gehört zu den Gästen und bleibt Kern.
  - Prüfspalte: `stores/visual-review.ts:85, 169` (`api.studioCheck.show`, `api.studio.resolveSource`, Store `studio-check`), `composables/use-repeat-checks.ts:17, 96` (Prüftab im Store `browser-tabs`) und `components/workflow/ReviewCheckActions.vue`.
  - Board: `TicketFooter.vue:62, 96` („Im Studio öffnen“).
  - Rahmen ohne Behälter:
    - `RightSidebarContent.vue:15-20, 140` (`StudioSidebarTabs`, `StudioSidebarCard`);
    - das „+“ in der Kopfzeile (`sidebar-heading-actions.ts:83`, `SidePanel.vue:113, 202`; das Howto sagt bisher: Kopfzeilen von Erweiterungen haben keine Aktionen).
  - Rahmen mit Behälter:
    - `SidePanel.vue:36, 203` → `sidebarLists`;
    - `EnvironmentDialogs.vue:32-33` → `dialogs`;
    - `use-environment-followers.ts:20-24, 93-101` → `followers`;
    - `use-ribbon-counts.ts:32` und `ribbon-counts.ts:108` → `ribbonCount`;
    - Ribbon-Bereich `studio` aus `CORE_RIBBON_AREAS`/`WITH_OVERVIEW` (`shared/ribbon-areas.ts:23, 67`), `ribbon.ts:47`, `ribbon-entries.ts:17`, `go-commands.ts:42`, `sidebar-heading.ts:52` und `go-studio` (`app-menu-commands.ts:190`, `search/sources/actions.ts:86`) → `ribbonAreas`;
    - Seite `studio` (`frame/pages.ts:16, 85`, `MainPages.vue:40, 77`) → `pages`;
    - `studio-escape` (`commands.ts:331`, `key-overview.ts:138`) → `uiCommands`;
    - `commands.ts:21` importiert die Typen aus `studio-menu-commands.ts`.
- **Die Assistenten (31) hängen mitten im Studio.**
  - Haupt: ihre Dateien liegen in der Zone `studio`, und `routes/{interviews,ideation,personas,research-pool}.ts` importieren `../../studio`. Sie brauchen aus dem Studio nur `STUDIO_FOLDER` (`studio/read.ts`).
  - Renderer: `TitleBar.vue:27, 185`, `FeatureBacklogHeader.vue:5, 61` und `stores/browser-tabs.ts:27, 160` importieren den Store `interviews`, und der öffnet die Seite `studio` (`stores/interviews.ts:72`). Ohne Schnitt bleibt `assembly → studio` (Kriterium 9), und die Probe (Kriterium 6) bricht im Kern.
- **Laufende Arbeit:** Die Warteschlange der Übergaben entsteht in `routeStudioHandoffs` (`routes/studio-handoffs.ts:58-138`). Für `running()`/`closing` zieht sie nach `provides`.
- **MCP:** Endet der Pipe-Server, antwortet `server-run.ts:45, 91` mit `gateway-gone` bzw. `gateway-unreachable`; beide stehen schon in `STUDIO_REFUSALS`. `dispose` des Werkzeugs (`studio/tool.ts:268-272`) schließt den Listener (`adapters/studio-tool/host.ts:141`). Ob dabei offene Grants widerrufen werden und ob der Pipe nach dem Wiedereinschalten neu bindet, beim Umsetzen bestätigen.
- **`uses` im Haupt-Teil zwingt keinen Import:** `defineMainPlugin` hat `uses?: U` optional, mit dem Vorgabetyp `{ [K in UsesOf<P>]: AnyMainPlugin }` (`ipc/plugins/define.ts:57-60, 78-82`). 31 kann `uses: ['design-studio']` in den Daten nennen, ohne den Haupt-Teil des Studios zu importieren.
- **32 (Plan vom 2026-12-18)** wählt für `extensionTools.start` eine Haupt-Fähigkeit `extension-tools` mit einem Anbieter. Einen Beitrag schließt 26 dort als Einzel-Haken aus. 30 folgt dem (Offen 3).
- **Fallow:** `src/main/ipc/plugins/<id>/**` fällt in `.fallowrc.main.jsonc` unter `assembly`. Kriterium 9 braucht für den Haupt-Teil eine eigene Zone vor `assembly`.

### Schnitt

| Teil | Wohin | Zone |
|---|---|---|
| `src/main/browser/*` (Gast-Motor und Chat-Vorschau) | `src/main/chat-preview/` (Kern); `createBrowserStudio`/`BrowserStudio` → `createGuestTabs`/`GuestTabs` | neu `chat-preview` (erlaubt `page`, `terminal`), `browser` fällt weg |
| Bau der Gäste (`previewGuests`, `browserHost`) | `src/main/app/guest-parts.ts` (Kern) | `assembly` |
| `routeBrowser`, Vertrag `browser.*`, Katalog `browser` | bleiben Kern | – |
| `src/main/studio/` ohne Assistenten | bleibt | `studio`, nur der Haupt-Teil importiert es |
| Assistenten (`interview-*`, `persona-*`, `personas`, `ideation`, `idea-files`, `research-pool`) | `src/main/studio-assistants/` (Kern bis 31) | neu `studio-assistants` (erlaubt `providers`) |
| `STUDIO_FOLDER` | `src/shared/studio/folder.ts` | shared |
| `routes/studio*.ts`, `app/studio-parts.ts`, `app/studio-tool-parts.ts`, der Studio-Teil von `app/browser-sources.ts` | `src/main/ipc/plugins/design-studio/` | `core-plugin-main/design-studio`; in `.fallowrc.main.jsonc` neu `design-studio` |
| Vertrag `studio`, `studioNotes`, `studioHandoffs`, `studioCheck` | Daten der Erweiterung (`contract`) | – |
| Katalog `studio` | Teil der Erweiterung; die Texte der Assistenten (`studio-interview.ts`, `studio-personas.ts`, `studio-insight.ts`, `studio.interview/ideas/pool`) ziehen unter den neuen Kern-Schlüssel `studioAssistants` (bis 31) | – |
| Renderer: `components/studio/` (ohne Assistenten), `components/browser/{StudioView,StudioComparison,StudioDraftActions,NoteMarkers,CompareBar,BrowserTabBar,BrowserViewportDialog,AreaDialog,ElementListDialog}.vue` (die letzten vier nach Inventur), Stores `studio*`, `visual-review`-Teil des Prüftabs | Eigentum der Erweiterung, eingehängt nur über ihren Renderer-Teil | – |

### Schnittstelle des Reiter-Behälters (Anschluss für 31)

Allgemein im Host, nach Q22 (siehe Offen 4); der Behälter selbst gehört dem Studio:

```ts
// src/shared/plugins/define.ts: Daten eines Anbieters
export interface Container<Item> { readonly kind: 'container'; readonly item?: Item }   // nur Typ
export const container = <Item>(): Container<Item> => ({ kind: 'container' })
// definePlugin({ …, containers?: { readonly [name: string]: Container<unknown> } })

// src/shared/plugins/design-studio/tabs.ts: der Eintrag, ohne Vue (Komponenten als object)
export interface StudioTab {
  readonly id: string                                              // je Erweiterung eindeutig
  readonly entry?: object                                          // über den Prototypen (Knopf, Liste; heute Interviews, Ideen, Recherche)
  readonly panel?: { readonly load: () => Promise<{ default: object }> }  // nimmt die Seitenleiste ein (Ideen, Recherche)
  readonly stage?: { readonly load: () => Promise<{ default: object }> }  // nimmt die Bühne der Seite ein (Interview)
  readonly open: () => boolean                                     // liest Stores, wie ribbonCount
  readonly close: () => void                                       // ruft das Studio, wenn ein Browser-Tab aktiv wird
}
// Daten: containers: { tabs: container<StudioTab>() }

// src/renderer/src/plugins/define.ts: Beitrag eines Nutzers
readonly offers?: { readonly [U in UsesOf<P>]?: { readonly [C in keyof ContainersOf<U>]?: readonly ItemOf<U, C>[] } }
// ContainersOf<U> und ItemOf<U, C> lesen die Daten aus `CorePlugins` nach `id`; kein Import über Erweiterungen hinweg.

// src/renderer/src/stores/plugin-slots.ts: Leser im Anbieter
offersTo<U, C>(id: U, container: C): readonly ItemOf<U, C>[]   // nur laufende Teile, in der Folge der Liste
```

- **Lauf:** Das Studio liest `[...builtInTabs, ...offersTo('design-studio', 'tabs')]`. Geht ein Beitragender aus, fällt sein Eintrag aus dem Store `plugin-slots`; ist er offen, ruft das Studio vorher `close()`.
- **Mit 31:** Die vier Assistenten stehen in 30 als `builtInTabs` im Renderer-Teil des Studios. 31 verschiebt sie wörtlich nach `offers['design-studio'].tabs` seines eigenen Teils, ohne den Behälter umzubauen.
- **Haupt-Seite:** 31 braucht keinen Dienst des Studios. `provided` bleibt intern (Werkzeug, Übergaben, Registrierung der Gäste), und `uses` sorgt nur für Startfolge und „braucht Design-Studio“.

### Dateien

Neu:
- `src/main/chat-preview/` (verschoben aus `src/main/browser/`, alle Dateien samt `index.ts`).
- `src/main/studio-assistants/` (verschoben, mit `index.ts`).
- `src/main/app/guest-parts.ts`.
- `src/shared/studio/folder.ts`.
- `src/shared/plugins/design-studio/index.ts`, `tabs.ts`.
- `src/main/ipc/plugins/design-studio/index.ts`, `parts.ts` (aus `studio-parts.ts` und `studio-tool-parts.ts`), `sources.ts` (Studio-Teil von `browser-sources.ts`), `routes.ts`, `notes.ts`, `handoffs.ts`, `check.ts` (aus den vier `routes/studio*.ts`).
- `src/renderer/src/plugins/design-studio/index.ts`, `tabs.ts` (`builtInTabs`), `check-tab.ts` (Umsetzung der Fähigkeit).
- `src/shared/capabilities/check-tab.ts` (Offen 1).
- `tests/web/plugins/design-studio/` (Beispieldaten aus `tests/unit/fake-api.ts` und `tests/web`).

Geändert:
- **Listen:** `src/shared/plugins/index.ts`, `src/main/ipc/plugins/index.ts`, `src/renderer/src/plugins/index.ts`.
- **Haupt:**
  - `src/main/ipc/routes/all.ts`: Importe 8, 9, 63, 77-80 und die Felder `browser`, `studioTool` (201-204) fallen; `guests: GuestTabs` kommt dazu; `studioFiles` und 426-440 fallen, außer `routeBrowser`.
  - `src/main/app/compose.ts`: Statt `createAppStudio` (143-144) steht `createGuests`. `wake` (266) kommt aus `capabilities.get('studio-tool')`, `...studio` (388) fällt, die Wächter fragen `guests.isGuest`.
  - `src/main/app/native-lifecycle.ts`, `app-parts.ts`, `host-parts.ts`: `captureStore` und `studioTool` gehen nach `pluginPorts`, `browserHost` bleibt Kern.
  - `src/shared/capabilities/{names,index}.ts`, neu `studio-tool.ts`: Fähigkeit `studio-tool` (Offen 3).
  - `src/main/sessions/{new-session,resume}.ts`, `src/main/ipc/plugins/inbox/index.ts`: Werkzeugsatz über `capabilities.get('studio-tool')`.
  - `src/main/ipc/routes/{browser,native,interviews,ideation,personas,research-pool}.ts`: Importe.
  - `src/main/chat-preview/preview-guests.ts`: `register({ resolve, captureStore, stored }) → Disposable`.
- **Renderer:**
  - `plugins/define.ts`: `offers`, `pageAside`.
  - `frame/plugin-slots.ts`, `stores/plugin-slots.ts`: `offersTo`, `pageAside`.
  - `frame/*`: Bereich `studio` aus dem Kern streichen; `components/frame/{SidePanel,RightSidebarContent,MainPages,TitleBar}.vue`; `components/dialogs/EnvironmentDialogs.vue`; `components/workflow/{TicketFooter,FeatureBacklogHeader,ReviewCheckActions}.vue`.
  - `composables/{use-environment-followers,use-ribbon-counts,use-repeat-checks}.ts`, `stores/{browser-tabs,visual-review,interviews}.ts`.
- **Shared:** `shared/ribbon-areas.ts`, `app-menu-commands.ts`, `commands.ts`, `key-overview.ts`, `contract/index.ts`, `i18n/{de,en}/index.ts` und die Katalogdateien der Assistenten, `plugins/define.ts` (`containers`).
- **Konfiguration und Tests:**
  - `.fallowrc.main.jsonc`;
  - `scripts/quality/plugin-removal.json`;
  - `tests/unit/main/app/compose-fakes.ts`, `tests/e2e/build/main.ts`;
  - Spiegel der verschobenen Tests: `tests/unit/main/browser/` → `chat-preview/`, die Assistenten aus `tests/unit/main/studio/` nach `studio-assistants/`.

Gelöscht:
- `src/main/browser/` (verschoben);
- `src/main/app/{studio-parts,studio-tool-parts}.ts` (verschoben), `src/main/ipc/routes/studio{,-notes,-handoffs,-check}.ts` (verschoben);
- `browser-sources.ts` (geteilt);
- die Zeile `studio` in `sidebar-heading-actions.ts`.

### Schritte

Jede Phase endet grün (Typprüfungen und gezielte Tests) und ist ein eigener Commit.

1. **Kern-Zone `chat-preview`** (Kriterien 2 und 3).
   - Ordner verschieben, Namen nach der Tabelle oben.
   - `createGuests` in `guest-parts.ts` baut die Gäste ohne `registered`. `nativePreview(…, guests)`, und `routeBrowser` bekommt `guests.tabs`.
   - `preview-guests.ts` bekommt `register(…)`. `dispose` schließt alle Tabs der Art `studio` und fällt auf `blocked` und `noStoredTabs()` zurück.
   - Zone `chat-preview` anlegen, `browser` streichen.
   - Fenster: `stores/browser-tabs.ts` verliert `useInterviewsStore` und den festen Sprung zur Seite `studio`. Ein Haken `onStudioTab` meldet das Studio an (schließt offene Reiter, öffnet die Seite). Was die Probe im Store sonst noch findet (etwa `use-studio-draft`), ordnet Schritt 7 zu.
2. **Assistenten aus der Zone `studio`** (Kriterium 9; Anschluss 31; Offen 2).
   - Dateien nach `src/main/studio-assistants/`, `STUDIO_FOLDER` nach shared, Zone `studio-assistants`.
   - Katalog unter `studioAssistants`.
   - Der Kern nennt keine Seite und keinen Bereich der Erweiterung als Literal-Typ. Sonst bricht die Probe, weil `studio` ohne Erweiterung kein `PageKind`/`RibbonArea` ist.
   - Darum nimmt der Store `view` `navigatePluginPage(name: string)` und `sidebar.setArea` einen Bereich als `string`. Beide prüfen zur Laufzeit gegen die laufenden Erweiterungen und geben sonst `false`.
   - `stores/interviews.ts:72, 77` nutzt das. `TitleBar.vue` und `FeatureBacklogHeader.vue` zeigen den Knopf „Interview“ nur mit `pluginPageRuns('studio')`.
   - Die Dateien der Assistenten im Fenster bleiben Kern bis 31 und stehen nicht in der Liste von `design-studio`.
3. **Kanten des Kerns lösen** (Kriterien 1, 3, 5).
   - Fähigkeit `studio-tool` (Offen 3), Haupt, ein Anbieter, `OFFERED_BY: 'core'`, in der Form von `extension-tools` aus 32.
     - Methoden: `start({ environment, root }) → { config, key }`, `bind({ key, session })`, `cancel({ key })`, `wake({ session })`, alle asynchron.
     - Leser sind `new-session.ts:387`, `sessions/resume.ts:197` und die Inbox (`inbox/index.ts:142`), je über `capabilities.get('studio-tool')`.
     - Ohne Anbieter bleibt die Session auf dem Dateiweg, wie heute ohne `host.server`.
   - Fähigkeit `check-tab` (Offen 1): `visual-review.ts` und `use-repeat-checks.ts` fragen `capabilities.get('check-tab')`. Ohne Anbieter steht der Zustand `unavailable`, den `backgroundStatus` schon kennt, und der Bildvergleich fehlt.
   - „Im Studio öffnen“ wird ein `ticketHints`-Beitrag am Ort `details` (`TicketRef.feature`, 26).
   - Neuer Behälter `pageAside` (rechte Seitenleiste zu einer eigenen Seite der Erweiterung) statt der festen Studio-Zweige in `RightSidebarContent.vue`.
   - Die Kopfzeile darf ein „+“ zeigen: In den Daten `ribbonAreas.<bereich>.add: { title }`; die Liste bietet `showAddMenu(opener)` und `addMenu`; `SidePanel` ruft das für Bereiche von Erweiterungen.
   - `studio-menu-commands.ts` zieht in die Daten der Erweiterung; `commands.ts` verliert den Import.
4. **Erweiterung in den drei Listen** (Kriterien 1 und 4).
   - Daten `design-studio`: `title`, `contract` (vier Bereiche), `messages`, `ribbonAreas.studio` (`overview: true`, `page: 'studio'`, `focus: true`, `icon`, `searchIcon: 'code'`, `add`), `pages.studio` (`hidden: true`), `uiCommands['studio-escape']`, `containers.tabs`, `capabilities: ['check-tab']`. `uses` bleibt leer.
   - Haupt-Teil in der Form von 19:
     - `provides(context)` baut Quellen, `core.guests.register(…)`, Werkzeug und Prüftab-Freigaben (Ports `studioTool`, `captureStore` aus `core.ports`), die Warteschlange der Übergaben und die Notizen.
     - `routes` meldet die vier Bereiche an.
     - `contributes` liefert `running` (Übergaben in Zustellung) und `closing(count)` aus dem eigenen Katalog; `capabilities` liefert `studio-tool`.
   - Vor dem Start (Q17, Tabelle wie in 19):

     | Weg | vor dem Start |
     |---|---|
     | `browser.restore`, `browser.openTab` einer Studio-Quelle | Beim Einschalten meldet das Studio einen Stellvertreter an: `guests.register(standIn)`, wie `capabilities.standIn` in 26. Der erste Aufruf aktiviert. |
     | `browser.save` ohne Registrierung | `false`, schreibt `APP_FILES.browserTabs` nicht; gemerkte Tabs gehen nicht verloren |
     | `studio-tool.start`/`bind`/`cancel` | Stellvertreter aktiviert (der Start kommt aus der Studio-Seite) |
     | `studio-tool.wake` (jedes Fortsetzen) | Stellvertreter aktiviert einmal. Rückfall nur mit Rückmeldung: `wake` liest vorher nur `APP_FILES.studioTool` (Risiken). |
     | `running`, `closing` | neutral: 0, nichts (ohne Start keine Übergabe) |
     | Bereiche `studio.*` usw. | Stellvertreter-Routen aus 19 |
     - `own` beendet das Werkzeug: Der Pipe-Server schließt, und die Grants werden widerrufen.
   - Renderer-Teil: `pages.studio` (`load` → `StudioView.vue`), `sidebarLists.studio` (asynchron), `ribbonCount.studio`, `followers` (Stores des Studios), `dialogs` (zuordnen, Dev-Adresse), `ticketHints`, `pageAside.studio`, `capabilities['check-tab']`.
   - `all.ts` und `compose.ts` ohne Studio.
5. **Reiter-Behälter** (Kriterium 7): `containers`/`offers`/`offersTo` wie oben. `StudioPanel.vue` und `StudioView.vue` lesen die Reiter, die Assistenten stehen in `builtInTabs`.
6. **Abschalten und Grants** (Kriterien 4 und 5).
   - Die Rückfrage geht über `runningWorkOf` wie bei der Inbox.
   - Abgeschaltet: Die Gäste schließen die Studio-Tabs, der Store `browser-tabs` lässt Tabs ohne `chat` fallen, solange das Studio nicht läuft, die Seite schließt zum Raster (Host), und Ribbon und Liste fallen über `areaRuns`.
   - `capabilities.get('studio-tool')` ist `undefined`: `wake` gibt keinen Grant, ein neuer Start keine Datei für `--mcp-config`.
7. **Zonen und Probe** (Kriterien 6 und 9).
   - `.fallowrc.main.jsonc`: neue Zone `design-studio` (`src/main/ipc/plugins/design-studio/**`) vor `assembly`.
     - Ihre `allow`-Liste kommt aus den echten Importen der verschobenen Dateien, heute `studio`, `chat-preview`, `sessions`, `terminal`, `page` und `host`.
     - Dazu eine Zone `plugin-host` für den Host der Haupt-Teile (`src/main/ipc/plugins/*.ts` ohne `index.ts`, `ipc/sender.ts`). `design-studio` darf sie nutzen; `plugin-host` erlaubt `design-studio` nicht, sonst entstünde ein Kreis (Regel 2 im Kopf der Datei).
     - Die Liste `plugins/index.ts` bleibt in `assembly`, und `assembly` erlaubt `design-studio`. Die genaue Liste bestätigt der Umsetzer mit `npm run quality:change`.
   - `assembly`: ohne `studio` und `browser`, dafür mit `chat-preview` und `studio-assistants`.
   - Eintrag `design-studio` in `plugin-removal.json`: die drei Ordner, `src/main/studio/**`, Studio-Teile von `src/shared/studio/**` und `src/shared/i18n/*/studio.ts`, `components/studio/**` ohne Assistenten, die Studio-Komponenten unter `components/browser/`, `stores/studio*`, eigene Tests.
   - `except` mit Begründung: was Chat-Vorschau oder Prüfspalte lesen (`check-tab.ts`, `ids.ts`, `reanchor.ts`, `studio-refusal.ts`, `studio-tool.ts` für den MCP-Prozess …).
   - Die Probe von Hand iterieren, bis sie grün ist.
8. **Messung** (Kriterium 8), siehe Messweg.
9. **Doku**, siehe unten.

### Messweg Startzeit (Kriterium 8)

Wie im Plan von 19 (`scripts/measure/measure-start.mjs`), nur mit diesen Abweichungen:
- Bau „vorher“ ist der Merge-Stand vor dem ersten Commit von 30, Bau „nachher“ der Stand nach Schritt 7; Ausgabe nach `artifacts/start-30/`.
- Frisches Profil, also Studio an nach der Vorgabe. Bestanden mit Median `usable` nachher ≤ 1,05 × vorher.
- Rohwerte, alle vier Abschnitte, Rechner und Last kommen in den Kommentar.
- „Lädt erst beim ersten Gebrauch“ belegen zwei Dinge:
  - Ein Unit-Test zeigt, dass `provides` vor dem ersten Aufruf von `studio.*` nicht lief (19, `core-activation`).
  - Der Bau hat `StudioView` und `StudioPanel` nicht im Einstiegs-Chunk (`npm run budget`).

### Tests

| Datei | Projekt | Was |
|---|---|---|
| `tests/unit/main/chat-preview/*` (verschoben aus `browser/`) | node | unverändert grün |
| `tests/unit/main/chat-preview/preview-guests.test.ts` (neu) | node | Ohne `register` öffnet ein Studio-Tab nicht (`blocked`), Chat-Tabs öffnen. `register` öffnet Studio-Tabs, `dispose` schließt nur sie. |
| `tests/unit/main/app/native-lifecycle.test.ts` | node | Kriterium 3: Vorschau mit Gästen ohne Registrierung öffnet und nimmt auf. |
| `tests/unit/main/ipc/plugins/design-studio.test.ts` (neu) | node | Kriterien 4 und 8: Vor dem ersten `studio.read` lief `provides` nicht. Mit `startSwitched`/`switchMainPlugins` ab: Bereiche weg, `register` freigegeben, Pipe-Server zu. `running` zählt Übergaben in Zustellung, `runningWorkOf('design-studio')` fragt. |
| `tests/unit/main/adapters/studio-tool/server-run.test.ts` (neu) | node | Kriterium 5: Gateway geschlossen → `gateway-unreachable`, abgebrochen → `gateway-gone`. |
| `tests/unit/main/studio/tool.test.ts` | node | Kriterium 5: Nach `dispose` gibt `wake` keinen Grant, `start` gibt `undefined`. |
| `tests/unit/main/sessions/new-session.test.ts`, `resume.test.ts` | node | `studio-tool` über `capabilities` statt `studioTool`; ohne Anbieter bleibt die Session auf dem Dateiweg. |
| `tests/unit/main/chat-preview/preview-guests.test.ts` | node | Ohne Registrierung schreibt `save` nicht; der Stellvertreter aktiviert beim ersten `restore`. |
| `tests/unit/main/ipc/plugins/inbox.test.ts` | node | `capabilities.get('studio-tool')?.wake` statt `studioTool.wake` |
| `tests/unit/renderer/src/stores/view.node.test.ts` | renderer-node | `navigatePluginPage` und `setArea` mit einem Namen ohne laufende Erweiterung → `false` |
| `tests/unit/main/ipc/routes/coverage.test.ts`, `tests/unit/main/app/compose*.test.ts` | node | grün mit der Liste |
| `tests/unit/shared/plugins/design-studio.test.ts` (neu) | node | Kriterium 1: in `corePlugins`; nach frischem Lesen der Einstellungen an (`pluginSwitches` aus 32). Alte Namen bleiben (Kanäle, `go-studio`, `studio-escape`, Bereich `studio`). |
| `tests/unit/shared/plugins/containers.test.ts` | node | Typtests: `offers` an einen Behälter ohne `uses` oder mit falschem Eintrag scheitert (`@ts-expect-error`). |
| `tests/unit/shared/capabilities/catalog.test.ts` | node | `check-tab` im Katalog |
| `tests/unit/renderer/src/plugins/design-studio.node.test.ts` (neu) | renderer-node | Seite mit `load`, Liste asynchron, Zähler, `pageAside` |
| `tests/unit/renderer/src/stores/plugin-slots.node.test.ts` | renderer-node | `offersTo` nur laufender Teile, in Folge |
| `tests/unit/renderer/src/components/studio/StudioPanel.test.ts` (neu oder erweitert) | dom | Kriterium 7: Probe-Erweiterung mit `uses: ['design-studio']` und `offers.tabs`. Ihr Eintrag steht an, fehlt ohne Neustart nach `setEnabled(probe, false)`; offen schließt er dabei. |
| `tests/unit/renderer/src/stores/visual-review.node.test.ts`, `composables/use-repeat-checks` | renderer-node | Ohne Anbieter `check-tab` → `unavailable`, kein Aufruf von `api.studioCheck` |
| `tests/unit/renderer/src/components/frame/plugin-area.test.ts` | dom | „+“ der Kopfzeile für einen Bereich mit `add` |
| `tests/lint/zone-der-erweiterungen.test.ts`, `plugin-removal-list.test.ts`, `feste-texte.test.ts`, `richtungen.test.ts` | lint | neue Zonen und Liste |
| `tests/e2e/jobs/16-minimap-einstellen/studio-aus-und-an.e2e.mjs` (neu) | e2e | Kriterium 4: abschalten, Ribbon und Seite weg, Rückfrage bei laufender Übergabe, wieder an |
| `tests/e2e/jobs/03-mit-einer-session-arbeiten/chat-vorschau-ohne-studio.e2e.mjs` (neu, vorher `docs/e2e-teststrategie.md` lesen) | e2e | Kriterium 3 |

### Prüfbefehle für den Umsetzer

- Typprüfungen:
  - `npx tsc --noEmit --incremental --tsBuildInfoFile .tsbuildinfo/node.tsbuildinfo -p tsconfig.node.json`
  - `node --max-old-space-size=4096 node_modules/vue-tsc/bin/vue-tsc.js --noEmit --incremental --tsBuildInfoFile .tsbuildinfo/web.tsbuildinfo -p tsconfig.web.json`
  - `npx tsc --noEmit --incremental --tsBuildInfoFile .tsbuildinfo/e2e.tsbuildinfo -p tests/e2e/tsconfig.e2e.json`
- Tests:
  - `npx vitest run --project node tests/unit/main/chat-preview tests/unit/main/studio tests/unit/main/studio-assistants tests/unit/main/ipc tests/unit/main/app tests/unit/main/sessions tests/unit/main/adapters/studio-tool tests/unit/shared/plugins tests/unit/shared/capabilities`
  - `npx vitest run --project renderer-node tests/unit/renderer/src/plugins tests/unit/renderer/src/stores tests/unit/renderer/src/composables tests/unit/renderer/src/frame`
  - `npx vitest run --project dom tests/unit/renderer/src/components/studio tests/unit/renderer/src/components/browser tests/unit/renderer/src/components/frame tests/unit/renderer/src/components/sessions tests/unit/renderer/src/components/workflow`
- Lint: `npx vitest run --project lint tests/lint/zone-der-erweiterungen.test.ts tests/lint/plugin-removal-list.test.ts tests/lint/feste-texte.test.ts`, `npx oxlint`, `npm run quality:change`.
- Greps der Kriterien:
  - `routeStudio|createAppStudio|studioTool` in `all.ts` und `compose.ts` (leer);
  - `createChatPreview` unter `src/main/browser/` (Ordner fehlt);
  - `"studio"|"browser"` in `allow` von `assembly` (leer).
- `npm run probe:remove -- design-studio`, allein auf dem Rechner.
- E2E: `npm run build:e2e`, dann `node tests/e2e/run.mjs --files=16,03,17` (Job 17 ganz, er deckt das Studio ab).
- `npm run live`: Studio aus/an, Kopfzeile mit „+“, rechte Seitenleiste, Chat-Vorschau ohne Studio.

### Doku

- `docs/breaking-changes.md`, §Erweiterungs-API, Skizze:
  > **Design-Studio als Kern-Erweiterung** (erweiterungen/30, Stand <Datum>):
  > - Das Studio ist die Kern-Erweiterung `design-studio`, an nach der Vorgabe, abschaltbar. Kanäle (`studio.*`, `studio-notes.*`, `studio-handoffs.*`, `studio-check.*`, `browser.*`), Befehls-IDs (`go-studio`, `studio-escape`, `studio-*` der Kontextmenüs), der Ribbon-Bereich `studio`, `APP_FILES` (`studio.json`, `studio-handoffs.json`, `studio-tool.json`, `browserTabs`) und die Art `--minimap-mcp-server=studio` bleiben.
  > - Abgeschaltet: Der Server „studio“ antwortet mit `gateway-unreachable`, und es gibt keinen neuen Grant. Gemerkte Tabs bleiben auf der Platte.
  > - Neu im Host:
  >   - Daten `containers` (Behälter für Nutzer einer Erweiterung) und Renderer `offers`;
  >   - `pageAside`;
  >   - `ribbonAreas.<bereich>.add` (Kopfzeile mit „+“);
  >   - Fähigkeit `check-tab`;
  >   - Fähigkeit `studio-tool` statt `studioTool` in `RouteDependencies`.
  > - Weg für bestehende Erweiterungen: keiner, es kommt nur hinzu.
- `docs/howto/neue-kern-erweiterung.md`:
  - Vorbilder um das Studio ergänzen (`containers`/`offers`, `pageAside`, „+“ in der Kopfzeile). Der Satz „Kopfzeilen … haben keine Aktionen“ wird ersetzt.
  - Unter „Dienste“: Behälter für Nutzer (`containers`, `offers`, `offersTo`).
- `docs/architecture.md`:
  - Zeile 80 (Bereich `studio`): Kern-Erweiterung `design-studio`, Teile unter `src/*/plugins/design-studio/`.
  - Zeile 125: `src/main/browser/sources.ts` wird `src/main/chat-preview/sources.ts`; die Gäste gehören zum Kern.
  - Zeilen 190-198 (Ideen, Recherche): die Pfade `studio/ideation.ts`, `idea-files.ts` und `research-pool.ts` zeigen nach `src/main/studio-assistants/`.
- `.scratch/erweiterungen/specs/architektur.md`: §3 mit einer Zeile „Studio aus `routeAll`/`compose.ts` → Liste; Gäste bleiben Kern“; §5 mit den Behältern „Beitrag an eine genutzte Erweiterung (`offers`)“ und „rechte Seitenleiste einer Seite“.
- `docs/erweiterungs-api.md`: kein Eintrag, nur Kern (`offers` vorerst nicht für Nutzer).
- `GLOSSARY.md`:
  - **Studio**: Satz „Kern-Erweiterung `design-studio`, abschaltbar; die Gastseiten der Chat-Vorschau gehören zum Kern“.
  - **Kern-Erweiterung**: Beispiel ergänzen.

### Gemeinsame Dateien

- **Angefasst:**
  - `src/main/ipc/routes/all.ts` (etwa 25 Zeilen weg, `guests` dazu);
  - `src/main/app/compose.ts` (Gäste, `wake`, Wächter, `...studio`);
  - `src/main/ipc/plugins/contributions.ts`: nicht angefasst (der Werkzeugsatz geht über `capabilities`);
  - `src/renderer/src/frame/plugin-slots.ts` (`offers`, `pageAside`);
  - alle drei Listen (je ein Eintrag; auf die Sätze nach `id` aus 19).
- **Weiter geteilt:**
  - `shared/plugins/define.ts` und `renderer/src/plugins/define.ts` mit 19, 25, 26, 28, 29;
  - `shared/capabilities/*` mit 26, 27, 32;
  - `ribbon-areas.ts` und `frame/*` mit 29;
  - `.fallowrc.main.jsonc`, `plugin-removal.json` und `inbox/index.ts` mit 27 und 31;
  - `app-parts.ts`/`host-parts.ts`/`compose-fakes.ts` mit 19 und 32;
  - Doku mit allen.

### Risiken

- **Umfang:** etwa 190 Dateien, mit Umzügen. Die Phasen müssen einzeln grün sein, sonst ist der Diff nicht prüfbar (Offen 5).
- **Inventur:** Die Grenze im Fenster (`use-studio-draft`, `browser-marking`, `AreaDialog`, `ElementListDialog`, Texte `t.studio.*` in Kern-Komponenten) steht erst nach einem Lauf der Probe fest. Schritt 7 iteriert, Befunde kommen in den Kommentar.
- **Chat-Vorschau im E2E:** Es gibt keine Journey dafür (nur `tests/e2e/real/browser-host.e2e.mjs`). Die neue braucht womöglich einen Fake-Gast, und Aufwand und Ort richten sich nach `docs/e2e-teststrategie.md`.
- **Start:** Folger des Studios (`studio.read`, `browser.restore`) beim Öffnen eines Ordners lösen den Haupt-Teil aus. Die Messung auf der Startseite trifft das nicht; der erste Ordner wird etwas langsamer.
- **Zeilen:** `all.ts` (444) und `compose.ts` (498) schrumpfen; `preview-guests.ts` (264) wächst um `register`.
- **Reihenfolge:** Die Typen von `offers` hängen an den Sätzen nach `id` (19) und an `CorePlugins`; ohne 19 geht das nicht.
- **Probe nach 31:** Ab 31 trägt `studio-assistants` mit `offers['design-studio']` bei. `npm run probe:remove -- design-studio` bricht dann dort, wenn die Probe Erweiterungen mit `uses` auf die entfernte nicht mit entfernt. Das bleibt für 22/31 festzulegen: Nutzer mit entfernen oder `except`.
- **`wake` aktiviert das Studio** beim ersten Fortsetzen irgendeiner Session. Das kostet einmal `provides`. Ist das messbar teuer, liest `wake` vor dem Stellvertreter nur `APP_FILES.studioTool`.

### Offen (Nutzer)

1. **Prüfspalte ohne Studio** (Bildvergleich und Wiederholprüfung nutzen Prüftab und `studioCheck`).
   - (a) Fähigkeit `check-tab` (Renderer, ein Anbieter: `approval()`, `resolve(source)`, `activate(tabId)`). Ohne Anbieter zeigt die Prüfspalte `unavailable` ohne Bildvergleich.
   - (b) Die Prüfspalte fragt, ob die Seite `studio` läuft, und blendet aus.
   - (c) Bildvergleich und Wiederholprüfung ziehen ganz ins Studio, als Beitrag an das Board.
   - **Empfehlung (a)**, wie 26 und 27: Der Kern kennt keinen Anbieter.
2. **Assistenten während 30** (bis 31 Kern, aber im Studio).
   - (a) 30 schneidet sie heraus:
     - Haupt in die Zone `studio-assistants`, Texte unter `studioAssistants`;
     - im Fenster `builtInTabs` des Studios;
     - Seite und Bereich nur über Namen als `string` mit Prüfung zur Laufzeit; die Knöpfe in Titelzeile und Backlog hinter `pluginPageRuns('studio')`.
   - (b) 30 und 31 in einem Lauf.
   - (c) `assembly` behält `studio` bis 31, und die Probe toleriert die Assistenten. Kriterien 6 und 9 wären dann erst mit 31 erfüllt.
   - **Empfehlung (a).** 31 schließt dann ohne Umbau an.
3. **Werkzeugsatz je Session** (`studioTool.start`/`wake`, gleiche Form wie `extensionTools.start` in 32).
   - (a) Eigene Haupt-Fähigkeit `studio-tool` (ein Anbieter: `start`, `bind`, `cancel`, `wake`), in derselben Form wie `extension-tools` aus 32.
   - (b) Eine gemeinsame Fähigkeit `session-tools` (Regel „viele“) für „studio“ und „extensions“; dafür baut 30 `extension-tools` aus 32 um.
   - (c) Ein Beitrag in `MainContributions`. Nach 26 ist das ein Einzel-Haken, und 32 verwirft ihn.
   - **Empfehlung (a)**, wie 32 empfiehlt: Die Lebensläufe unterscheiden sich (`bind`/`cancel`/`wake`). (b) kann später aus beiden entstehen.
4. **Wie trägt 31 Reiter bei, ohne das Studio zu importieren?**
   - (a) allgemein im Host: Daten `containers`, Renderer `offers`, Store `offersTo`, typisiert über `CorePlugins` (Skizze oben). Der Behälter selbst bleibt beim Studio.
   - (b) Eine Ausnahme der Zonen: Ein Teil darf die Daten seiner `uses` importieren (Lint und fallow je Paar).
   - (c) Der Typ steht im Kern (`src/shared/studio/tabs.ts`).
   - **Empfehlung (a).** Sie ist allgemein für Q22 und baut keinen Reiter-Behälter des Kerns (verworfenes (b) aus Entscheidung 5).
5. **Ein Ticket oder zwei?**
   - (a) Ein Ticket mit Phasen-Commits.
   - (b) Teilen in 30a „Gäste und Chat-Vorschau als Kern, Kanten lösen“ (Schritte 1 bis 3) und 30b „Studio in die Liste“ (Schritte 4 bis 9).
   - **Empfehlung (a)**, weil die Entscheidungen stehen. (b), wenn der Lauf parallel zu 27/29 konfliktarm bleiben soll.

### Abweichungen vom Ticket

- **Kriterium 1:** `routeBrowser` bleibt in `routeAll`, weil die Chat-Vorschau den Bereich `browser.*` nutzt. Der Grep gilt für `routeStudio`, `createAppStudio` und `studioTool`.
- **Kriterium 2:** Mit der Vorschau zieht der ganze Gast-Motor in die Zone `chat-preview`. Die Zone `browser` gibt es danach nicht mehr; das Studio liefert nur `register(…)`.
- **Kriterium 4:** „Browser-Tabs enden“ heißt: Die Tabs der Art `studio` enden. Chat-Tabs der Vorschau bleiben.
- **Neue Behälter, die das Ticket nicht nennt:** `containers`/`offers`, `pageAside`, `ribbonAreas.add` und die Fähigkeiten `check-tab` und `studio-tool`. Ohne sie bleibt eine Kante vom Kern zum Studio.
- **Die Assistenten werden in 30 umgestellt** (Zone, Texte, `builtInTabs`), ohne Erweiterung zu werden (Offen 2).
- **„Im Studio öffnen“** steht als Hinweis am Ticket (Ort `details`) statt im Fuß. Im Fenster mit `npm run live` prüfen.

## Comments
