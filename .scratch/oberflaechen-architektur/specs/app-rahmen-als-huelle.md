# App-Rahmen als reine Hülle

Stand 24.12.2026 · Profil: komplex · Pull Request: `pr-feature-app-rahmen-als-huelle-6344940` · Prüfung: [24.12.2026](../../../docs/review/plan-app-rahmen-als-huelle-2026-12-24.md)

Der Plan beschreibt ein Zielbild und seine Stufen. Der Abschnitt „Entwurf“ ist ein Vorschlag für G5, kein beschlossener Vertrag.

## Problem

Wer eine neue Ansicht baut oder einen Bereich der Oberfläche ändert, muss den Rahmen ändern. Der Rahmen ist keine Hülle, er kennt seine Fachbereiche. Gemessen auf `main` (`72fe200df`):

- `components/frame/*.vue` enthält 46 Importe von 42 verschiedenen Komponenten anderer Bereiche in 18 Dateien, gleich oder nachgeladen (Sessions 18, Terminal 5, Board 3, Arbeitsstände 3, je 2 aus Workflows, Einstellungen, Projektkarte, Vorschau und Agentenzugriff, je 1 aus Start, Einrichtung, Import, Erweiterungen, Explorer, Dialoge und Kosten; ohne `ui/`) und 37 verschiedene Stores. Quelle: `grep` über `from` und `import()` in `components/frame/*.vue`. Dazu kommen 9 Importe der reinen Module unter `frame/` in Sessions (6), Terminal, Suche und Explorer.
- Nicht in diesen Zahlen (nachgezählt nach der Prüfung vom 24.12.2026): `App.vue` importiert 8 Komponenten aus Sessions, Dialogen, Start, Einrichtung, Suche und Whiteboard und 9 Stores. `components/frame/*.vue` importiert 23 Mal reine Module anderer Bereiche (Sessions 11, Explorer 5, Terminal 4, je 1 aus Workflows, Einstellungen und Suche) und 41 verschiedene Composables. In `components/frame/` und `frame/` liegen außerdem Dateien, die dem Namen nach einem Fachbereich gehören, etwa `SidebarFeatureList.vue`, `SidebarWorkflowList.vue`, `ProviderQuota.vue` und `frame/studio-layout.ts`.
- Drei Komponenten des Rahmens verdrahten Fachbereiche von Hand:
  - `components/frame/SidePanel.vue`: `FileExplorer`, `SessionTree`, `SettingsNavigation`, `WorkContextsPanel`, `ProjectMapPanel`.
  - `components/frame/MainPages.vue`: Board, Workflows, Kosten, Archiv, Beendete, Einstellungen, Importe, Projektkarte, Arbeitsstand, Prüfansicht.
  - `components/frame/LayoutPane.vue`: `FilePreview`, `PaneTerminal`, `ShellPane`, `ReadingView`, `NativeChat`, `RunMonitor`, `WorktreeDiffPane`.
- Die Kernbereiche umgehen die Plugin-API. `CORE_RIBBON_AREAS` (`src/shared/core-ribbon-areas.ts`) nennt sechs feste Bereiche, `simplePages` und `PageKind` (`frame/pages.ts`) feste Seiten, `Content` (`frame/layout.ts`) eine geschlossene Menge von neun Feldinhalten. Die 14 Kern-Erweiterungen (`src/shared/plugins/index.ts`) melden dieselben Dinge als Daten an.
- Ein Renderer-Teil hat 25 Arten von Beiträgen (`RendererPlugin` in `plugins/define.ts`, mit Seiten und Fähigkeiten), 11 davon nach Maß einer Funktion: `nativeChat`, `terminalSession`, `studioOffer`, `studioFrame`, `studioProposals`, `stdioSettings`, `ticketHints`, `featureHints`, `sessionOverviewItems`, `overviewButtons`, `openQuestion`. `PluginPaneKind` (`frame/plugin-slots.ts`) ist eine geschlossene Menge mit Namen aus Git, Inbox und Studio, und die Datei importiert Typen des Studios. Jeder neue Einhängepunkt ändert die Host-API.
- Ersetzen gibt es nur an drei Stellen: „die erste gewinnt“ bei Fähigkeiten und bei sechs Behältern für genau einen Anbieter (`openQuestion`, `nativeChat`, `terminalSession`, `studioOffer`, `studioFrame`, `studioProposals`), `pageAside` für die eigene Seite, `paneKinds` je Dateiendung. Einen eingebauten Bereich kann keine Erweiterung ersetzen.
- Die vier Dateien, die Bereiche von Hand verdrahten, ändern sich laufend: in den 14 Tagen bis zum 24.12.2026 `SidePanel.vue` 36, `frame/pages.ts` 23, `LayoutPane.vue` 22 und `MainPages.vue` 21 Commits (`git log --since='14 days ago' --no-merges`). Das Review „Soll und Ist“ vom 23.12.2026 (`docs/review/architektur-soll-ist-2026-12-23.md` auf dem Branch `feature/architektur-soll-ist`, noch nicht in `main`) nennt `EnvironmentView.vue` mit 88 Commits als meistgeänderte Datei der Oberfläche; sie hält aber nur 3 der 46 Importe. Dasselbe Review führt `stores/view.ts` als Druckstelle (Hotzone 10); den Rahmen als Hülle behandelt es nicht.

Alle Zahlen oben gelten für `components/frame/` und `frame/`. Mit der Grenze aus Entscheidung 9 zählen auch `start/`, `setup/`, `dialogs/` und `ui/` zum Rahmen. Dann fallen 3 der 46 Importe weg (sie zeigen in diese Ordner), und es kommen 18 dazu: `dialogs/` importiert 15 Komponenten anderer Bereiche (Sessions 6, Suche 3, Board 2, je 1 aus Autopilot, Kosten, Erweiterungen und Terminal), `setup/` 3 (Board 2, Sessions 1), `start/` und `ui/` keine. Von den 8 Importen in `App.vue` bleiben 3 (`BackgroundStatus`, `AppSearch`, `WhiteboardHost`). Stores, Composables und reine Module dieser Ordner sind noch nicht gezählt.

Was schon trägt und bleibt: Anzeige und Logik sind getrennt und geprüft (reine Module, Regel für Composables, höchstens 150 Zeilen Skript, `componentApi`). Die Schnittstelle zum Hauptprozess ist ein Vertrag aus Schemas mit einem Zugang (`app/api.ts`). Ereignisse kommen über `follow` und den Katalog. Erweiterungen sind Daten, bevor ihr Code läuft (Q17).

## Hypothese

Wir glauben, dass ein Rahmen, der nur Regionen und Register kennt, zusammen mit Kernbereichen, die sich wie Erweiterungen anmelden, dazu führt, dass eine neue Ansicht, ein neuer Bereich oder eine ersetzte Ansicht ohne Änderung am Rahmen und an der Host-API entsteht.

Widerlegt ist sie, wenn der Umzug der ersten Kernbereiche neue Behälter nach Maß im Rahmen braucht, oder wenn sich Fokus, Verlauf, Tabs und die Lebensdauer einer Ansicht nicht über einen Ansichts-Vertrag führen lassen. Explorer und Kosten allein prüfen das nicht: Sie haben keinen Zustand, der einen Wechsel überstehen muss. Der harte Fall ist die Lebensdauer. Ein Terminal bleibt montiert und wird zwischen Kachel, Feld und rechter Leiste umgehängt (`EnvironmentTerminals.vue`, `tileSlots`, `paneStages`); Board und Anordnung bleiben hinter einer Seite montiert (`hidden`, `MainPages.vue`). Darum gehört eine Ansicht mit Zustand in das erste Inkrement.

Die Probe ist festgelegt (Entscheidung 10): das Terminal über Kachel, Feld und rechte Leiste. Braucht es dafür einen Behälter nach Maß im Rahmen, ist die Hypothese widerlegt. Eine Bühne, die der Bereich über denselben Vertrag anmeldet wie jede Ansicht und die auch ein anderer Bereich anmelden könnte, zählt nicht als solcher; braucht der Rahmen dafür eine Datei oder einen Behälter eigens für das Terminal, ist die Hypothese widerlegt (Entscheidung 12). Dazu ersetzt eine Test-Erweiterung in Stufe 2 eine eingebaute Ansicht, noch ohne Oberfläche für die Wahl.

## Ziel

| Messgröße | Heute | Ziel | Quelle |
| --- | --- | --- | --- |
| Dateien des Rahmens und der Host-API, die eine Probe-Erweiterung mit einer Ansicht und einem Ribbon-Bereich ändert | nicht messbar: Der Weg fehlt | 0 | Test in der CI (A14, Entscheidung 11) |
| Importe des Rahmens in Fachbereiche (Komponenten; nur `components/frame/`, mit der Grenze aus Entscheidung 9 sind es 61 und 3 in `App.vue`) | 46 | 0 | fallow-Zone `renderer-frame` |
| Stores von Fachbereichen im Rahmen | unbekannt (37 Stores gesamt; welcher dem Rahmen gehört, sagt heute keine Datei, siehe A13) | 0 | fallow, nach der Zuordnung aus A13 |
| Feste Listen für Bereiche, Seiten und Feldinhalte im Rahmen | 3 (`CORE_RIBBON_AREAS`, `simplePages`/`PageKind`, `Content`) | 0 | Code |
| Importe der reinen Module unter `frame/` in Fachbereiche | 9 | 0 | fallow |
| Beiträge nach Maß einer Funktion in der Host-API | 11 | 0 | `plugins/define.ts` |
| Dateien des Rahmens, die eine neue Seite ändert | 2 (`pages.ts`, `MainPages.vue`) | 0 | Rezept `ansicht-im-hauptbereich.md` |

Die erste Zeile ist das Ergebnis, die übrigen sind Hilfsgrößen (Entscheidung 11). Gemessen nach jeder Stufe. Für den Nutzer ändert sich bis Stufe 6 nichts Sichtbares, mit einer Ausnahme: Feste Kern-Erweiterungen stehen ab Stufe 2 als Zeile in Einstellungen › Erweiterungen (Entscheidung 8).

## Umfang

Das kleinste Inkrement, das die Hypothese prüft, sind die Stufen 0 bis 2: die Grenze messen und einfrieren, das Ansichtsregister mit dem Ansichts-Vertrag bauen, dann Explorer und Kosten umziehen und eine Ansicht mit Zustand als Probe durch den Vertrag führen (das Terminal über Kachel, Feld und rechte Leiste). Dazu kommt eine Probe-Erweiterung, die eine Ansicht und einen Ribbon-Bereich anmeldet und eine eingebaute Ansicht ersetzt. Scheitert die Probe an einem Behälter nach Maß im Rahmen, ist die Hypothese widerlegt, und der Plan geht zurück nach G2 (Entscheidung 10).

Nicht enthalten:

- Nutzer-Erweiterungen aus `extension.json`. Sie folgen später (Entscheidung 3). #289 ist seit dem 21.12.2026 gemergt; woran der Schritt jetzt hängt, ist offen.
- Ein Umzug der Dateien nach `features/` (architecture/76 und ADR 0021 gelten).
- DOM-Zugriff einer Erweiterung außerhalb der Behälter des Hosts (ADR 0021 gilt).
- Änderungen am Hauptprozess, außer was `definePlugin` an Daten braucht.
- Neue Gestaltung. Bis auf die Zeilen der festen Kern-Erweiterungen in Einstellungen › Erweiterungen (Entscheidung 8) und die Wahl des Anbieters in Stufe 6 ändert sich kein Bildschirm.

## Anforderungen

- **A1** · muss · Der Rahmen (`components/frame/`, `frame/`, `App.vue` und was nach Entscheidung 9 dazuzählt, siehe „Einteilung“) importiert keine Komponente, keinen Store, kein Composable und kein reines Modul eines Fachbereichs. Eine fallow-Regel prüft es; ein Verstoß lässt `npm run check` scheitern. Für Komponenten und reine Module reicht der Ordner; für Stores und Composables braucht die Regel die Zuordnung aus A13. · Quelle: Entscheidung 1, Befund „Problem“
- **A2** · muss · Die Regionen des Rahmens sind eine geschlossene, beschriebene Menge: Titelzeile, Ribbon, linke Leiste, Hauptbereich (Tabs, Seite, Felder), rechte Leiste, Statusleiste, Überlagerungen (Dialoge, Rückfragen, Hinweise). · Quelle: Anliegen vom 24.12.2026
- **A3** · muss · Jede Ansicht hat eine Typ-ID und steht in einem Ansichtsregister. Eine Region zeigt eine Ansicht nur über ihre ID und ihre Angaben, nie über einen Import. · Quelle: Entscheidung 2
- **A4** · muss · Jeder Bereich, den die „Einteilung“ als Erweiterung führt, meldet Ribbon-Bereiche, Seiten, Feldinhalte, Listen der Seitenleiste und Statuswörter über `definePlugin` und `defineRendererPlugin` an. Welche Bereiche das sind, sagt allein diese Tabelle. Die festen unter ihnen tragen `switch: 'fixed'`, wie Git. · Quelle: Entscheidungen 1 und 9
- **A5** · muss · Eine Erweiterung kann eine Ansicht gleichen Typs ersetzen, auch eine eingebaute. Je Typ gilt genau eine. Einstellungen › Erweiterungen zeigt, wer gilt, als Wort, und lässt wählen. Fällt der Ersatz aus oder wird er abgeschaltet, gilt die eingebaute ohne Neustart. · Quelle: Entscheidung 2
- **A6** · muss · Kein sichtbarer Unterschied bis Stufe 6, außer den Zeilen der festen Kern-Erweiterungen in Einstellungen › Erweiterungen (Entscheidung 8). Gemerkte Werte lesen sich weiter: `sidebarTabs`, `ribbonOrder`, Tabs, Anordnungen der Felder, Verlauf. Die IDs der Bereiche und Seiten bleiben. · Quelle: `src/shared/ribbon-areas.ts` („nie umbenennen“)
- **A7** · muss · Behälter nach Maß einer Funktion gehören dem Bereich, der sie zeigt, als Fähigkeit im Namensraum seiner Erweiterung (Muster `design-studio.tabs`). `frame/plugin-slots.ts` importiert keinen Typ eines Fachbereichs. · Quelle: Review vom 18.12.2026, Punkt 4 (`.scratch/erweiterungen/spec.md`)
- **A8** · muss · Fokus, Esc, Verlauf, Tabs, Ansagen und die Rückfrage beim Verlassen bleiben beim Rahmen. Eine Ansicht bekommt und meldet sie über einen Ansichts-Vertrag (Props, Ereignisse, `expose`), nicht über Stores des Rahmens. Der Vertrag regelt auch die Lebensdauer: Eine Ansicht erklärt, ob sie verdeckt montiert bleibt, ob sie ohne Neuaufbau in eine andere Region umzieht und was sie beim Abhängen behält. Die Regeln aus ADR 0049 gelten unverändert: ein Zuhause je Inhalt, nie zwei Ansichten, die in dieselbe Session schreiben, höchstens der vordere Tab und der zuletzt gezeigte Workspace-Tab montiert. · Quelle: Q13 (`.scratch/erweiterungen/spec.md`), ADR 0049
- **A9** · muss · Das Budget des Einstiegs hält. Eine Ansicht lädt erst, wenn eine Region sie zeigt, außer sie ist ausdrücklich gleich geladen. · Quelle: `npm run budget`, Q17
- **A10** · soll · Die Inhalte der Felder sind offen: Art und Angaben, geprüft mit dem Schema der Erweiterung, die die Art anmeldet. Ein gespeichertes Feld mit unbekannter Art bleibt erhalten und steht als „nicht verfügbar“. · Quelle: `unresolved` in `frame/layout.ts`
- **A11** · soll · Eine Ansicht spricht eine andere nie direkt an. Sie löst einen Befehl aus oder gibt dem Rahmen einen Wunsch (`navigate`), und sie folgt Ereignissen. · Quelle: Anliegen vom 24.12.2026
- **A12** · soll · Die Rezepte unter `docs/howto/` für Seite, Feld, Ribbon-Bereich und Statuswort beschreiben nur noch den Weg über die Erweiterung. · Quelle: `docs/howto/ansicht-im-hauptbereich.md`
- **A13** · muss · Jede Datei unter `stores/` und `composables/` gehört prüfbar genau einem Bereich oder dem Rahmen. Beide Ordner sind heute flach (201 und 370 Einträge); ohne Zuordnung kann keine Zone einen Store des Rahmens von dem eines Bereichs unterscheiden. Der Weg ist eine gepflegte Liste (Entscheidung 6). · Quelle: Karte, „Offene Fragen“; `.fallowrc.jsonc`
- **A14** · muss · Eine Probe-Erweiterung meldet eine Ansicht und einen Ribbon-Bereich an und ersetzt eine eingebaute Ansicht. Ihre eigenen Dateien stehen in einer Liste nach dem Muster von `scripts/quality/plugin-removal.json`. Ein Test in der CI prüft zweierlei: Ansicht und Bereich erscheinen, und außerhalb ihrer eigenen Dateien nennen nur die Listen der Erweiterungen die Probe. Kein Treffer ihrer ID oder ihrer Dateien steht unter `components/frame/`, `frame/`, `App.vue`, `plugins/define.ts`, `src/shared/plugins/define.ts`, `src/shared/capabilities/` und `src/shared/core-ribbon-areas.ts`. Heute scheitert das an der letzten Datei: Der Ribbon-Bereich einer Kern-Erweiterung muss in `CORE_PLUGIN_RIBBON_AREAS` stehen. · Quelle: Entscheidungen 10 und 11

## Entwurf

Vorschlag für G5. Namen und Formen sind offen, bis der Architektur-Review sie bestätigt.

### Einteilung: Rahmen oder Erweiterung

Die Regel (Entscheidung 9): Zum Rahmen zählt, was ohne geöffnete Umgebung läuft. Alles andere meldet sich als Erweiterung an; A4 gilt für jede Zeile „Erweiterung“. Die Tabelle nennt jeden Ordner unter `components/` (37, Stand `b5010dc47`). Die Zuordnung einzelner Ordner ist ein Vorschlag nach der Regel und wird im Grilling bestätigt. Entscheidung 1 nennt sechs Kernbereiche; die Tabelle führt mehr, und jede Zeile darüber hinaus ist Vorschlag. Ein Fall ist offen: `App.vue` hängt `AppSearch`, `WhiteboardHost` und `BackgroundStatus` auf der Ebene der App ein, also auch ohne Umgebung. Nach der Regel könnten sie zum Rahmen zählen; die Tabelle führt Suche und Whiteboard als Erweiterung.

| Einteilung | Ordner unter `components/` | Anmerkung |
| --- | --- | --- |
| Rahmen | `frame`, `ui`, `start`, `setup`, `dialogs` | `dialogs` nur, soweit app-weit (Beenden, Tastenübersicht); ein Dialog eines Fachs zieht zu seinem Bereich. Fachdateien in `frame` ziehen ebenfalls um, etwa `SidebarFeatureList.vue`, `SidebarWorkflowList.vue`, `SidebarReviewList.vue`, `ProviderQuota.vue`, `StartingSessionPane.vue` |
| Feste Kern-Erweiterung, neu | `sessions`, `terminal`, `workflow` (Board), `workflows`, `explorer`, `environment-file`, `preview`, `work-contexts`, `project-map`, `settings`, `costs`, `autopilot` | Entscheidung 1 und Q11; Vorschau, Arbeitsstände und Projektkarte nennt Entscheidung 1 nicht, „fest“ ist dort noch zu begründen |
| Erweiterung, fest oder schaltbar offen | `search`, `whiteboard`, `agent-access`, `outside-import`, `extensions`, `mcp-server`, `browser` | `extensions` hält die Liste der Erweiterungen und damit den Weg zurück; das spricht für „fest“ |
| Schon Kern-Erweiterung | `agent-inbox`, `canvas`, `diagrams`, `git-bar`, `git-review`, `github-center`, `harness-details`, `interactions`, `pull-requests`, `studio`, `studio-assistants`, `system-monitor`, `worktrees` | bleiben, wie sie sind |

### Schichten

```mermaid
flowchart TD
  subgraph Rahmen["Rahmen (Hülle)"]
    Regions["Regionen: Titelzeile, Ribbon, linke Leiste, Hauptbereich, rechte Leiste, Statusleiste, Überlagerungen"]
    Host["ViewHost: zeigt eine Ansicht nach Typ-ID"]
    Reg["Register: Ansichten, Befehle, Beiträge je Region"]
    Nav["Navigation: View, Tabs, Felder, Verlauf, Fokus"]
  end
  subgraph Ext["Erweiterungen (fest, schaltbar, später Nutzer)"]
    Data["Daten: definePlugin (ohne Vue)"]
    Part["Renderer-Teil: Lader je Ansicht"]
    Area["Bereich: Komponenten, Composables, Stores, reine Module"]
  end
  Data --> Reg
  Part --> Reg
  Regions --> Host --> Reg
  Host -->|lädt beim Zeigen| Area
  Area -->|Befehl, navigate| Nav
  Area --> Api["app/api.ts → Vertrag → Hauptprozess"]
  Area --> Shared["src/shared: Entscheidungen"]
```

Die Richtung ist einseitig: Bereiche kennen die API des Rahmens, der Rahmen kennt keinen Bereich. Nur die Liste der Renderer-Teile (`plugins/index.ts`) importiert die Teile.

### Was Obsidian wie macht und was hier dafür steht

| Obsidian | Minimap heute | Ziel |
| --- | --- | --- |
| `Plugin.onload()` registriert imperativ | `definePlugin` als Daten, Start beim ersten Gebrauch | bleibt, gilt auch für Kernbereiche |
| `registerView(type, factory)` und Leaves in jeder Region | `pages`, `paneKinds`, `panes`, `sidebarLists`, je eigener Weg | ein Ansichtsregister, eine Ansicht nennt ihre Regionen |
| `addRibbonIcon` | `ribbonAreas`, daneben `CORE_RIBBON_AREAS` | nur `ribbonAreas` |
| `addStatusBarItem` | `statusItems`, daneben feste Einträge in `EnvironmentStatusBar.vue` | nur Beiträge |
| `addCommand` | `menuCommands`, `uiCommands`, Register in `src/shared/commands.ts` | bleibt |
| `addSettingTab` | `settingsSections`, `settingsGroup`, daneben feste Abschnitte | nur Beiträge |
| Ein Plugin ersetzt eine View durch gleichen Typ | „die erste gewinnt“ nur bei Fähigkeiten | Ersetzen je Ansichtstyp mit sichtbarer Wahl (A5) |

### Skizze der Daten

In den Daten einer Erweiterung (ohne Vue, `src/shared/plugins/define.ts`):

```ts
definePlugin({
  id: 'explorer',
  switch: 'fixed',
  views: {
    // Typ-ID der Ansicht → wo sie stehen darf und welche Angaben sie braucht
    files: { regions: ['left'], title: (m) => m.explorer.title },
    file: { regions: ['pane'], params: v.object({ path: entry }) }
  },
  ribbonAreas: { explorer: { title, icon: 'folder', left: 'files', overview: false } },
  // Ersetzen: die Typ-ID einer Ansicht einer anderen Erweiterung
  replaces: {}
})
```

Im Renderer-Teil nur der Lader je Ansicht:

```ts
defineRendererPlugin(explorerPlugin, {
  views: { files: { load: () => import('…/FileExplorer.vue') }, file: { load: () => import('…/FilePreview.vue') } }
})
```

Der Ansichts-Vertrag, den `ViewHost` jeder Ansicht gibt und von ihr liest:

- Props: `params` (nach dem Schema geprüft), `active`, `hidden`.
- Ereignisse: `title` (Name im Tab), `close`.
- `expose`: `focus()`, wahlweise `canLeave()` für die Rückfrage beim Verlassen.
- Lebensdauer in den Daten der Ansicht: `keep: 'shown' | 'mounted'` (abbauen, wenn verdeckt, oder montiert bleiben) und `moves: true` für Ansichten, die der Rahmen umhängt statt neu aufbaut (Terminal). Ob der Rahmen das Umhängen selbst leistet oder der Bereich eine Bühne dafür anmeldet, zeigt die Probe in Stufe 2. Eine Bühne widerlegt die Hypothese nur, wenn der Rahmen sie kennt (Entscheidung 12).

Die Skizze ändert `definePlugin` und `defineRendererPlugin`. Beide gehören dem Bereich Erweiterungen; jede Änderung braucht einen Eintrag in `docs/breaking-changes.md` und den Abgleich mit erweiterungen/38 (Tabelle Behälter × Herkunft) und #289.

### Ersetzen

Eine Erweiterung nennt in `replaces` die Typ-ID. Das Register wählt je Typ einen Anbieter mit derselben Rechnung wie `chooseProviders` bei den Fähigkeiten und derselben Anzeige („steht zurück“). Die Wahl des Nutzers überschreibt die Folge der Liste. Die eingebaute Ansicht bleibt immer als Rückfall angemeldet.

## Entscheidungen

1. **Kernbereiche sind feste Kern-Erweiterungen** (Luis, 24.12.2026). Sessions, Board, Explorer, Workflows, Einstellungen und Kosten melden sich über die Plugin-API an wie Git. Das schärft Q11 aus dem Plan Erweiterungen: „fest“ heißt nicht abschaltbar, nicht „außerhalb der API“. · betrifft A1, A4
2. **Ersetzen je Ansichtstyp** (Luis, 24.12.2026). Keine Übernahme ganzer Regionen. · betrifft A3, A5
3. **Erst Kern, dann Nutzer** (Luis, 24.12.2026). Das Modell entsteht an den Kern-Erweiterungen und gilt als `unstable`. Nutzer-Erweiterungen folgen nach #289. Nachtrag: #289 ist seit dem 21.12.2026 gemergt; der Auslöser ist neu zu bestimmen (siehe „Offene Fragen“). · betrifft Umfang
4. **Kein Umzug nach `features/`.** architecture/76 gilt weiter. Die Grenze entsteht über Zonen, nicht über Ordner. · betrifft A1
5. **Erweiterungen schreiben nur in Behälter des Hosts.** ADR 0021 gilt weiter. · betrifft A8
6. **Die Zuordnung von Stores und Composables ist eine gepflegte Liste** (Luis, 24.12.2026): Datei → Bereich oder Rahmen, von fallow gelesen. Keine Unterordner in `stores/` und `composables/`: Ein Umzug von rund 570 Dateien träfe jeden offenen Pull Request, aus demselben Grund wie in architecture/76. · betrifft A1, A13
7. ~~**Kein Clickdummy für die Stufen 0 bis 5** (Luis, 24.12.2026), weil sich dort kein Bildschirm ändert.~~ · zurückgenommen am 24.12.2026: Die Begründung stammte vom Autor des Plans und war falsch. Feste Kern-Erweiterungen bekommen eine Zeile in Einstellungen › Erweiterungen, ab Stufe 2 ändert sich also ein Bildschirm. G4 ist wieder offen (Entscheidung 8). · betrifft A6
8. **Feste Kern-Erweiterungen stehen in Einstellungen › Erweiterungen** (Luis, 24.12.2026), mit dem Wort „fest“ und ohne Schalter, wie Git heute. Das ist die eine sichtbare Änderung vor Stufe 6: Ausnahme in A6, Eintrag in `docs/breaking-changes.md`, und G4 prüft diesen Bildschirm. · betrifft A4, A5, A6
9. **Rahmen ist, was ohne geöffnete Umgebung läuft** (Luis, 24.12.2026): Startseite, Einrichtung, app-weite Dialoge und `ui/`. Alles andere meldet sich als Erweiterung an, siehe „Einteilung“. · betrifft A1, A4
10. **Die Probe ist das Terminal, dazu eine kleine Ersetz-Probe** (Luis, 24.12.2026). Das Terminal geht über Kachel, Feld und rechte Leiste durch den Ansichts-Vertrag. Braucht es dafür einen Behälter nach Maß im Rahmen, ist die Hypothese widerlegt. Eine Test-Erweiterung ersetzt in Stufe 2 eine eingebaute Ansicht, ohne Oberfläche für die Wahl. · betrifft Hypothese, A5, A8, A14
11. **Das Ergebnis misst eine Probe-Erweiterung in der CI** (Luis, 24.12.2026). Sie bringt eine Ansicht und einen Ribbon-Bereich mit; ein Test prüft, dass dafür keine Datei des Rahmens und der Host-API geändert wird. Die sechs Zählungen bleiben Hilfsgrößen. · betrifft Ziel, A14
12. **Eine Bühne widerlegt die Hypothese nur, wenn der Rahmen sie kennt** (Luis, 24.12.2026). Braucht der Rahmen für das Umhängen des Terminals eine Datei oder einen Behälter eigens für das Terminal, ist die Hypothese widerlegt. Eine Bühne, die über denselben Vertrag läuft wie jede Ansicht und die auch ein anderer Bereich anmelden könnte, zählt nicht. · betrifft Hypothese, A8

## Stufen

Vorschlag für den Schnitt. Tickets entstehen erst nach G5.

| Stufe | Inhalt | Anforderungen | Hängt an |
| --- | --- | --- | --- |
| 0 | Grenze messen und einfrieren: Zuordnung von Stores und Composables zu Bereich oder Rahmen; Zone für den Rahmen mit Erlaubnisliste der heutigen Importe; die Liste darf nur schrumpfen | A1, A13 | – |
| 1 | Ansichtsregister, `ViewHost` und Ansichts-Vertrag; `MainPages.vue` liest nur noch das Register | A3, A8, A9 | oberflaechen-architektur/02, /04 |
| 2 | Linke Leiste und Ribbon aus dem Register; Explorer und Kosten als feste Kern-Erweiterungen; Probe mit dem Terminal über Kachel, Feld und rechte Leiste gegen den Ansichts-Vertrag; Probe-Erweiterung mit Ansicht, Ribbon-Bereich und kleinster Ersetzung | A4, A6, A8, A14 | Stufe 1 |
| 3 | Inhalte der Felder aus dem Register; `Content` wird offen | A10, A6 | Stufe 1, oberflaechen-architektur/03 |
| 4 | Statusleiste, Titelzeile und Überlagerungen als Beiträge je Region | A2 | Stufe 1 |
| 5 | Übrige Kernbereiche umziehen: Sessions und Workspace, Terminal, Board, Workflows, Arbeitsstände, Projektkarte, Einstellungen und die übrigen Erweiterungen der „Einteilung“ | A4, A11 | Stufen 2 bis 4 |
| 6 | Behälter nach Maß in Fähigkeiten der Bereiche; Ersetzen je Typ mit Anzeige und Wahl | A5, A7 | Stufe 5, #305 |
| 7 | Rezepte und `docs/architecture.md` nachführen; Erlaubnisliste aus Stufe 0 ist leer | A1, A12 | Stufe 6 |

Berührte Arbeit: #289 (Erweiterungs-Architektur, gemergt am 21.12.2026), #305 (Core Plugin Isolation, gemergt am 22.12.2026) und #277 (Tabs im Hauptbereich, gemergt am 23.12.2026) liegen in `main` und in der Basis dieses Plans. Stufe 1 wartet auf keinen von ihnen.

## Gates

Profil `komplex`, Einstieg in der Phase `loesung`; beides vom Nutzer bestätigt am 24.12.2026.

| Gate | Datum | Urteil | Wer | Beleg |
| --- | --- | --- | --- | --- |
| G1 | 2026-12-24 | erfüllt | Luis85 | `review-plan problem`: Der Befund ist nachgezählt und trägt ([Bericht](../../../docs/review/plan-app-rahmen-als-huelle-2026-12-24.md)) |
| G2 | 2026-12-24 | offen | – | `review-plan problem`: nicht erfüllt, zwei P0 ([Bericht](../../../docs/review/plan-app-rahmen-als-huelle-2026-12-24.md)); beantwortet mit den Entscheidungen 10 bis 12; die zweite Prüfung steht aus |
| G3 | 2026-12-24 | offen | – | `review-plan anforderungen`: nicht erfüllt, zwei P0 ([Bericht](../../../docs/review/plan-app-rahmen-als-huelle-2026-12-24.md)); beide entschieden mit den Entscheidungen 8 und 9; die P1 und die zweite Prüfung stehen aus |
| G4 | 2026-12-24 | offen | – | In dieser Phase fällig: der Bildschirm Einstellungen › Erweiterungen mit den Zeilen der festen Kern-Erweiterungen (Entscheidung 8). Die Wahl des Anbieters folgt vor Stufe 6 |
| G5 | 2026-12-24 | offen | – | Abschnitt „Entwurf“; `review-quality-attributes plan` und ein ADR stehen aus |

## Offene Fragen

### Aus der Prüfung vom 24.12.2026

Der [Bericht](../../../docs/review/plan-app-rahmen-als-huelle-2026-12-24.md) nennt 4 Befunde P0, 10 P1 und 4 P2. In den Plan eingearbeitet sind nur Tatsachen: die Zählungen im Abschnitt „Problem“, der Stand von #277, #305 und #289 und das wieder geöffnete G4. Alles Weitere ist eine Entscheidung und steht hier.

Die vier P0 sind entschieden (Entscheidungen 8 bis 12), bis auf einen Rest aus dem Befund zur Probe:

- Ab wann gilt „ohne Änderung an der Host-API“? Stufe 1 ändert `definePlugin` und `defineRendererPlugin` selbst.

Offen für das Grilling (P1):

- Wo liegt die Probe-Erweiterung aus A14, damit sie in den Listen steht und nicht ausgeliefert wird? Ihre Texte brauchen Einträge im Katalog (`src/shared/i18n/`), wie bei jeder Kern-Erweiterung.
- Einteilung im Einzelnen: Welche Dialoge unter `dialogs/` sind app-weit? Sind Suche, Whiteboard, Agentenzugriff, Import, Erweiterungen, MCP-Server und Browser fest oder schaltbar? Was begründet „fest“ für Vorschau, Arbeitsstände und Projektkarte?
- Welche Ansichtstypen dürfen ersetzt werden (Session, Terminal, Einstellungen › Erweiterungen), und was heißt „fällt aus“?
- Gilt die Wahl des Anbieters je App, Ordner oder Fenster? Was geschieht im zweiten Fenster, das die Ansicht gerade zeigt?
- A8 bündelt mehrere Pflichten: in einzelne IDs teilen, den Vorrang von ADR 0049 vor der Erklärung der Ansicht klären und sagen, was „nicht über Stores des Rahmens“ verbietet.
- A10 ist „soll“, das Ziel „`Content`: 0“ hängt aber daran. Gespeichert werden heute drei Arten, geprüft von einer geschlossenen Menge in `src/shared/contract/stored-layout.ts`; „unbekannte Art bleibt erhalten“ ändert diesen Vertrag und damit den Hauptprozess, den „Umfang“ ausschließt.
- „Ansicht“ und „Region“ brauchen einen Eintrag im Glossar. Ist das Raster mit seinen Kacheln eine Region oder eine Ansicht der Sessions?
- Titelzeile und Überlagerungen als Regionen mit Beiträgen (A2, Stufe 4) stehen gegen Q13 und gegen die Entscheidung vom 18.12.2026, Punkt 5 („Keine Behälter `titleBarItems`/`backlogActions`“) im Plan Erweiterungen.
- A7 nennt kein Kriterium für „nach Maß“ und sagt nichts zu den übrigen 14 Arten von Beiträgen. Der Katalog der Fähigkeiten gehört laut Plan Erweiterungen dem Kern.
- A13 ordnet alle 571 Dateien zu; für A1 reicht die Liste dessen, was dem Rahmen gehört. Es fehlt eine Klasse „gemeinsam“ (etwa `use-i18n`, `stores/dialogs`).
- Woran hängen Nutzer-Erweiterungen, seit #289 gemergt ist (Entscheidung 3)?
- Es fehlen Anforderungen für Fehler (eine feste Erweiterung oder der Lader einer Ansicht scheitert), Unterbrechung (Abschalten, während die Ansicht einen Entwurf oder eine Session hält), Nebenläufigkeit und Barrierefreiheit (Fokus und Ansage nach Tausch oder Ausfall).
- Größe je Stufe und die Bedingung, bei der nach Stufe 2 aufgehört wird.
- Löst „Kernbereiche auf die bestehenden Behälter umziehen und die Grenze einfrieren“ dasselbe Problem ohne Ansichtsregister? Die Seite einer Kern-Erweiterung steht schon heute in ihren Daten.

### Weitere

- Braucht die Wahl des Anbieters in Einstellungen › Erweiterungen (A5) einen Clickdummy, oder reicht das Muster der Fähigkeiten („steht zurück“)?
- Wie behandelt die Probe „Entfernen“ feste Kern-Erweiterungen? Heute ist Git die einzige.
- Welche Invarianten der Sessions (nie zwei Schreiber in einer Session) hängen heute an Stores, die der Rahmen hält (`stores/terminals.ts`), und müssen vor Stufe 5 einen eigenen Eigentümer bekommen?
- Ein ADR hält die Entscheidungen 1 und 2 fest, weil sie Q11 schärfen und die Host-API ändern. Nummer und Text entstehen mit G5.
