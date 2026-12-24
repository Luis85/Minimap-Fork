# App-Rahmen als reine Hülle

Stand 24.12.2026 · Profil: komplex · Pull Request: `pr-feature-app-rahmen-als-huelle-6344940`

Der Plan beschreibt ein Zielbild und seine Stufen. Der Abschnitt „Entwurf“ ist ein Vorschlag für G5, kein beschlossener Vertrag.

## Problem

Wer eine neue Ansicht baut oder einen Bereich der Oberfläche ändert, muss den Rahmen ändern. Der Rahmen ist keine Hülle, er kennt seine Fachbereiche. Gemessen auf `main` (`72fe200df`):

- `components/frame/*.vue` importiert 46 Komponenten aus anderen Bereichen, gleich oder nachgeladen (Sessions 18, Terminal 5, Board 3, Arbeitsstände 3, je 2 aus Workflows, Einstellungen, Projektkarte, Vorschau und Agentenzugriff, je 1 aus Start, Einrichtung, Import, Erweiterungen, Explorer, Dialoge und Kosten; ohne `ui/`) und 37 verschiedene Stores. Quelle: `grep` über `from` und `import()` in `components/frame/*.vue`. Dazu kommen 9 Importe der reinen Module unter `frame/` in Sessions (6), Terminal, Suche und Explorer.
- Drei Komponenten des Rahmens verdrahten Fachbereiche von Hand:
  - `components/frame/SidePanel.vue`: `FileExplorer`, `SessionTree`, `SettingsNavigation`, `WorkContextsPanel`, `ProjectMapPanel`.
  - `components/frame/MainPages.vue`: Board, Workflows, Kosten, Archiv, Beendete, Einstellungen, Importe, Projektkarte, Arbeitsstand, Prüfansicht.
  - `components/frame/LayoutPane.vue`: `FilePreview`, `PaneTerminal`, `ShellPane`, `ReadingView`, `NativeChat`, `RunMonitor`, `WorktreeDiffPane`.
- Die Kernbereiche umgehen die Plugin-API. `CORE_RIBBON_AREAS` (`src/shared/core-ribbon-areas.ts`) nennt sechs feste Bereiche, `simplePages` und `PageKind` (`frame/pages.ts`) feste Seiten, `Content` (`frame/layout.ts`) eine geschlossene Menge von neun Feldinhalten. Die 14 Kern-Erweiterungen (`src/shared/plugins/index.ts`) melden dieselben Dinge als Daten an.
- Ein Renderer-Teil hat 25 Arten von Beiträgen (`RendererPlugin` in `plugins/define.ts`, mit Seiten und Fähigkeiten), 11 davon nach Maß einer Funktion: `nativeChat`, `terminalSession`, `studioOffer`, `studioFrame`, `studioProposals`, `stdioSettings`, `ticketHints`, `featureHints`, `sessionOverviewItems`, `overviewButtons`, `openQuestion`. `PluginPaneKind` (`frame/plugin-slots.ts`) ist eine geschlossene Menge mit Namen aus Git, Inbox und Studio, und die Datei importiert Typen des Studios. Jeder neue Einhängepunkt ändert die Host-API.
- Ersetzen gibt es nur an drei Stellen: „die erste gewinnt“ bei Fähigkeiten, `pageAside` für die eigene Seite, `paneKinds` je Dateiendung. Einen eingebauten Bereich kann keine Erweiterung ersetzen.
- `components/frame/EnvironmentView.vue` ist die meistgeänderte Datei der Oberfläche: 88 Commits in 14 Tagen. Quelle: Review „Soll und Ist“ vom 23.12.2026 (`docs/review/architektur-soll-ist-2026-12-23.md` auf dem Branch `feature/architektur-soll-ist`, noch nicht in `main`). Dasselbe Review führt `stores/view.ts` als Druckstelle (Hotzone 10); den Rahmen als Hülle behandelt es nicht.

Was schon trägt und bleibt: Anzeige und Logik sind getrennt und geprüft (reine Module, Regel für Composables, höchstens 150 Zeilen Skript, `componentApi`). Die Schnittstelle zum Hauptprozess ist ein Vertrag aus Schemas mit einem Zugang (`app/api.ts`). Ereignisse kommen über `follow` und den Katalog. Erweiterungen sind Daten, bevor ihr Code läuft (Q17).

## Hypothese

Wir glauben, dass ein Rahmen, der nur Regionen und Register kennt, zusammen mit Kernbereichen, die sich wie Erweiterungen anmelden, dazu führt, dass eine neue Ansicht, ein neuer Bereich oder ein ersetzter Bereich ohne Änderung am Rahmen und an der Host-API entsteht.

Widerlegt ist sie, wenn der Umzug der ersten Kernbereiche neue Behälter nach Maß im Rahmen braucht, oder wenn sich Fokus, Verlauf, Tabs und die Lebensdauer einer Ansicht nicht über einen Ansichts-Vertrag führen lassen. Explorer und Kosten allein prüfen das nicht: Sie haben keinen Zustand, der einen Wechsel überstehen muss. Der harte Fall ist die Lebensdauer. Ein Terminal bleibt montiert und wird zwischen Kachel, Feld und rechter Leiste umgehängt (`EnvironmentTerminals.vue`, `tileSlots`, `paneStages`); Board und Anordnung bleiben hinter einer Seite montiert (`hidden`, ADR 0049). Darum gehört eine Ansicht mit Zustand in das erste Inkrement.

## Ziel

| Messgröße | Heute | Ziel | Quelle |
| --- | --- | --- | --- |
| Importe des Rahmens in Fachbereiche (Komponenten) | 46 | 0 | fallow-Zone `renderer-frame` |
| Stores von Fachbereichen im Rahmen | unbekannt (37 Stores gesamt; welcher dem Rahmen gehört, sagt heute keine Datei, siehe A13) | 0 | fallow, nach der Zuordnung aus A13 |
| Feste Listen für Bereiche, Seiten und Feldinhalte im Rahmen | 3 (`CORE_RIBBON_AREAS`, `simplePages`/`PageKind`, `Content`) | 0 | Code |
| Importe der reinen Module unter `frame/` in Fachbereiche | 9 | 0 | fallow |
| Beiträge nach Maß einer Funktion in der Host-API | 11 | 0 | `plugins/define.ts` |
| Dateien des Rahmens, die eine neue Seite ändert | 2 (`pages.ts`, `MainPages.vue`) | 0 | Rezept `ansicht-im-hauptbereich.md` |

Gemessen nach jeder Stufe. Für den Nutzer ändert sich bis Stufe 6 nichts Sichtbares.

## Umfang

Das kleinste Inkrement, das die Hypothese prüft, sind die Stufen 0 bis 2: die Grenze messen und einfrieren, das Ansichtsregister mit dem Ansichts-Vertrag bauen, dann Explorer und Kosten umziehen und eine Ansicht mit Zustand als Probe durch den Vertrag führen (das Terminal im Feld oder das Board). Die Probe darf scheitern; dann ändert sich der Vertrag, bevor Stufe 3 beginnt.

Nicht enthalten:

- Nutzer-Erweiterungen aus `extension.json`. Sie folgen, wenn #289 integriert ist (Entscheidung 3).
- Ein Umzug der Dateien nach `features/` (architecture/76 und ADR 0021 gelten).
- DOM-Zugriff einer Erweiterung außerhalb der Behälter des Hosts (ADR 0021 gilt).
- Änderungen am Hauptprozess, außer was `definePlugin` an Daten braucht.
- Neue Gestaltung. Bis auf die Wahl des Anbieters in Stufe 6 ändert sich kein Bildschirm.

## Anforderungen

- **A1** · muss · Der Rahmen (`components/frame/`, `frame/`, `App.vue`) importiert keine Komponente, keinen Store, kein Composable und kein reines Modul eines Fachbereichs. Eine fallow-Regel prüft es; ein Verstoß lässt `npm run check` scheitern. Für Komponenten und reine Module reicht der Ordner; für Stores und Composables braucht die Regel die Zuordnung aus A13. · Quelle: Entscheidung 1, Befund „Problem“
- **A2** · muss · Die Regionen des Rahmens sind eine geschlossene, beschriebene Menge: Titelzeile, Ribbon, linke Leiste, Hauptbereich (Tabs, Seite, Felder), rechte Leiste, Statusleiste, Überlagerungen (Dialoge, Rückfragen, Hinweise). · Quelle: Anliegen vom 24.12.2026
- **A3** · muss · Jede Ansicht hat eine Typ-ID und steht in einem Ansichtsregister. Eine Region zeigt eine Ansicht nur über ihre ID und ihre Angaben, nie über einen Import. · Quelle: Entscheidung 2
- **A4** · muss · Sessions und Workspace, Terminal, Board, Workflows, Explorer, Vorschau, Arbeitsstände, Projektkarte, Einstellungen und Kosten melden Ribbon-Bereiche, Seiten, Feldinhalte, Listen der Seitenleiste und Statuswörter über `definePlugin` und `defineRendererPlugin` an, als feste Kern-Erweiterungen (`switch: 'fixed'`, wie Git). · Quelle: Entscheidung 1
- **A5** · muss · Eine Erweiterung kann eine Ansicht gleichen Typs ersetzen, auch eine eingebaute. Je Typ gilt genau eine. Einstellungen › Erweiterungen zeigt, wer gilt, als Wort, und lässt wählen. Fällt der Ersatz aus oder wird er abgeschaltet, gilt die eingebaute ohne Neustart. · Quelle: Entscheidung 2
- **A6** · muss · Kein sichtbarer Unterschied bis Stufe 6. Gemerkte Werte lesen sich weiter: `sidebarTabs`, `ribbonOrder`, Tabs, Anordnungen der Felder, Verlauf. Die IDs der Bereiche und Seiten bleiben. · Quelle: `src/shared/ribbon-areas.ts` („nie umbenennen“)
- **A7** · muss · Behälter nach Maß einer Funktion gehören dem Bereich, der sie zeigt, als Fähigkeit im Namensraum seiner Erweiterung (Muster `design-studio.tabs`). `frame/plugin-slots.ts` importiert keinen Typ eines Fachbereichs. · Quelle: Review vom 18.12.2026, Punkt 4 (`.scratch/erweiterungen/spec.md`)
- **A8** · muss · Fokus, Esc, Verlauf, Tabs, Ansagen und die Rückfrage beim Verlassen bleiben beim Rahmen. Eine Ansicht bekommt und meldet sie über einen Ansichts-Vertrag (Props, Ereignisse, `expose`), nicht über Stores des Rahmens. Der Vertrag regelt auch die Lebensdauer: Eine Ansicht erklärt, ob sie verdeckt montiert bleibt, ob sie ohne Neuaufbau in eine andere Region umzieht und was sie beim Abhängen behält. Die Regeln aus ADR 0049 gelten unverändert: ein Zuhause je Inhalt, nie zwei Ansichten, die in dieselbe Session schreiben, höchstens der vordere Tab und der zuletzt gezeigte Workspace-Tab montiert. · Quelle: Q13 (`.scratch/erweiterungen/spec.md`), ADR 0049
- **A9** · muss · Das Budget des Einstiegs hält. Eine Ansicht lädt erst, wenn eine Region sie zeigt, außer sie ist ausdrücklich gleich geladen. · Quelle: `npm run budget`, Q17
- **A10** · soll · Die Inhalte der Felder sind offen: Art und Angaben, geprüft mit dem Schema der Erweiterung, die die Art anmeldet. Ein gespeichertes Feld mit unbekannter Art bleibt erhalten und steht als „nicht verfügbar“. · Quelle: `unresolved` in `frame/layout.ts`
- **A11** · soll · Eine Ansicht spricht eine andere nie direkt an. Sie löst einen Befehl aus oder gibt dem Rahmen einen Wunsch (`navigate`), und sie folgt Ereignissen. · Quelle: Anliegen vom 24.12.2026
- **A12** · soll · Die Rezepte unter `docs/howto/` für Seite, Feld, Ribbon-Bereich und Statuswort beschreiben nur noch den Weg über die Erweiterung. · Quelle: `docs/howto/ansicht-im-hauptbereich.md`
- **A13** · muss · Jede Datei unter `stores/` und `composables/` gehört prüfbar genau einem Bereich oder dem Rahmen. Beide Ordner sind heute flach (201 und 370 Einträge); ohne Zuordnung kann keine Zone einen Store des Rahmens von dem eines Bereichs unterscheiden. Der Weg ist eine gepflegte Liste (Entscheidung 6). · Quelle: Karte, „Offene Fragen“; `.fallowrc.jsonc`

## Entwurf

Vorschlag für G5. Namen und Formen sind offen, bis der Architektur-Review sie bestätigt.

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
- Lebensdauer in den Daten der Ansicht: `keep: 'shown' | 'mounted'` (abbauen, wenn verdeckt, oder montiert bleiben) und `moves: true` für Ansichten, die der Rahmen umhängt statt neu aufbaut (Terminal). Ob der Rahmen das Umhängen selbst leistet oder der Bereich eine Bühne dafür anmeldet, klärt die Probe in Stufe 2.

Die Skizze ändert `definePlugin` und `defineRendererPlugin`. Beide gehören dem Bereich Erweiterungen; jede Änderung braucht einen Eintrag in `docs/breaking-changes.md` und den Abgleich mit erweiterungen/38 (Tabelle Behälter × Herkunft) und #289.

### Ersetzen

Eine Erweiterung nennt in `replaces` die Typ-ID. Das Register wählt je Typ einen Anbieter mit derselben Rechnung wie `chooseProviders` bei den Fähigkeiten und derselben Anzeige („steht zurück“). Die Wahl des Nutzers überschreibt die Folge der Liste. Die eingebaute Ansicht bleibt immer als Rückfall angemeldet.

## Entscheidungen

1. **Kernbereiche sind feste Kern-Erweiterungen** (Luis, 24.12.2026). Sessions, Board, Explorer, Workflows, Einstellungen und Kosten melden sich über die Plugin-API an wie Git. Das schärft Q11 aus dem Plan Erweiterungen: „fest“ heißt nicht abschaltbar, nicht „außerhalb der API“. · betrifft A1, A4
2. **Ersetzen je Ansichtstyp** (Luis, 24.12.2026). Keine Übernahme ganzer Regionen. · betrifft A3, A5
3. **Erst Kern, dann Nutzer** (Luis, 24.12.2026). Das Modell entsteht an den Kern-Erweiterungen und gilt als `unstable`. Nutzer-Erweiterungen folgen nach #289. · betrifft Umfang
4. **Kein Umzug nach `features/`.** architecture/76 gilt weiter. Die Grenze entsteht über Zonen, nicht über Ordner. · betrifft A1
5. **Erweiterungen schreiben nur in Behälter des Hosts.** ADR 0021 gilt weiter. · betrifft A8
6. **Die Zuordnung von Stores und Composables ist eine gepflegte Liste** (Luis, 24.12.2026): Datei → Bereich oder Rahmen, von fallow gelesen. Keine Unterordner in `stores/` und `composables/`: Ein Umzug von rund 570 Dateien träfe jeden offenen Pull Request, aus demselben Grund wie in architecture/76. · betrifft A1, A13
7. **Kein Clickdummy für die Stufen 0 bis 5** (Luis, 24.12.2026), weil sich dort kein Bildschirm ändert. Für die Wahl des Anbieters in Stufe 6 bleibt die Frage offen. · betrifft A6

## Stufen

Vorschlag für den Schnitt. Tickets entstehen erst nach G5.

| Stufe | Inhalt | Anforderungen | Hängt an |
| --- | --- | --- | --- |
| 0 | Grenze messen und einfrieren: Zuordnung von Stores und Composables zu Bereich oder Rahmen; Zone für den Rahmen mit Erlaubnisliste der heutigen Importe; die Liste darf nur schrumpfen | A1, A13 | – |
| 1 | Ansichtsregister, `ViewHost` und Ansichts-Vertrag; `MainPages.vue` liest nur noch das Register | A3, A8, A9 | oberflaechen-architektur/02, /04; #277 gemergt |
| 2 | Linke Leiste und Ribbon aus dem Register; Explorer und Kosten als feste Kern-Erweiterungen; Probe mit einer Ansicht mit Zustand (Terminal im Feld oder Board) gegen den Ansichts-Vertrag | A4, A6, A8 | Stufe 1 |
| 3 | Inhalte der Felder aus dem Register; `Content` wird offen | A10, A6 | Stufe 1, oberflaechen-architektur/03 |
| 4 | Statusleiste, Titelzeile und Überlagerungen als Beiträge je Region | A2 | Stufe 1 |
| 5 | Übrige Kernbereiche umziehen: Sessions und Workspace, Terminal, Board, Workflows, Arbeitsstände, Projektkarte, Einstellungen | A4, A11 | Stufen 2 bis 4 |
| 6 | Behälter nach Maß in Fähigkeiten der Bereiche; Ersetzen je Typ mit Anzeige und Wahl | A5, A7 | Stufe 5, #305 |
| 7 | Rezepte und `docs/architecture.md` nachführen; Erlaubnisliste aus Stufe 0 ist leer | A1, A12 | Stufe 6 |

Berührte laufende Arbeit: #277 (Tabs im Hauptbereich, im Review) ändert `components/frame/` und `stores/view.ts`. #305 (Core Plugin Isolation, im Review) ändert die Listen der Erweiterungen. #289 (Erweiterungs-Architektur, im Bau) ändert den Beschreiber. Stufe 1 beginnt erst, wenn #277 gemergt ist.

## Gates

Profil `komplex`, Einstieg in der Phase `loesung`; beides vom Nutzer bestätigt am 24.12.2026.

| Gate | Datum | Urteil | Wer | Beleg |
| --- | --- | --- | --- | --- |
| G1 | 2026-12-24 | offen | – | Abschnitt „Problem“; unabhängige Prüfung `review-plan problem` steht aus |
| G2 | 2026-12-24 | offen | – | Abschnitte „Hypothese“ und „Ziel“ |
| G3 | 2026-12-24 | offen | – | Abschnitt „Anforderungen“; Entscheidungen 1 bis 3 vom Nutzer |
| G4 | 2026-12-24 | übersprungen | Luis85 | Stufen 0 bis 5 ändern keinen Bildschirm (Entscheidung 7); vor Stufe 6 neu zu öffnen, wenn die Wahl des Anbieters eine eigene Oberfläche bekommt |
| G5 | 2026-12-24 | offen | – | Abschnitt „Entwurf“; `review-quality-attributes plan` und ein ADR stehen aus |

## Offene Fragen

- Braucht die Wahl des Anbieters in Einstellungen › Erweiterungen (A5) einen Clickdummy, oder reicht das Muster der Fähigkeiten („steht zurück“)?
- Wie behandelt die Probe „Entfernen“ feste Kern-Erweiterungen? Heute ist Git die einzige.
- Welche Invarianten der Sessions (nie zwei Schreiber in einer Session) hängen heute an Stores, die der Rahmen hält (`stores/terminals.ts`), und müssen vor Stufe 5 einen eigenen Eigentümer bekommen?
- Ein ADR hält die Entscheidungen 1 und 2 fest, weil sie Q11 schärfen und die Host-API ändern. Nummer und Text entstehen mit G5.
