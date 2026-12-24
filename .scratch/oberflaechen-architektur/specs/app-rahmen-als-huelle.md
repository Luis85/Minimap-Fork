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

Was schon trägt und bleibt: Anzeige und Logik sind getrennt und geprüft (reine Module, Regel für Composables, höchstens 150 Zeilen Skript, `componentApi`). Die Schnittstelle zum Hauptprozess ist ein Vertrag aus Schemas mit einem Zugang (`app/api.ts`). Ereignisse kommen über `follow` und den Katalog. Erweiterungen sind Daten, bevor ihr Code läuft (Q17).

## Hypothese

Wir glauben, dass ein Rahmen, der nur Regionen und Register kennt, zusammen mit Kernbereichen, die sich wie Erweiterungen anmelden, dazu führt, dass eine neue Ansicht, ein neuer Bereich oder ein ersetzter Bereich ohne Änderung am Rahmen und an der Host-API entsteht.

Widerlegt ist sie, wenn der Umzug der ersten Kernbereiche neue Behälter nach Maß im Rahmen braucht, oder wenn sich Fokus, Verlauf, Tabs und die Lebensdauer einer Ansicht nicht über einen Ansichts-Vertrag führen lassen. Explorer und Kosten allein prüfen das nicht: Sie haben keinen Zustand, der einen Wechsel überstehen muss. Der harte Fall ist die Lebensdauer. Ein Terminal bleibt montiert und wird zwischen Kachel, Feld und rechter Leiste umgehängt (`EnvironmentTerminals.vue`, `tileSlots`, `paneStages`); Board und Anordnung bleiben hinter einer Seite montiert (`hidden`, `MainPages.vue`). Darum gehört eine Ansicht mit Zustand in das erste Inkrement.

## Ziel

| Messgröße | Heute | Ziel | Quelle |
| --- | --- | --- | --- |
| Importe des Rahmens in Fachbereiche (Komponenten) | 46 | 0 | fallow-Zone `renderer-frame` |
| Stores von Fachbereichen im Rahmen | unbekannt (37 Stores gesamt; welcher dem Rahmen gehört, sagt heute keine Datei, siehe A13) | 0 | fallow, nach der Zuordnung aus A13 |
| Feste Listen für Bereiche, Seiten und Feldinhalte im Rahmen | 3 (`CORE_RIBBON_AREAS`, `simplePages`/`PageKind`, `Content`) | 0 | Code |
| Importe der reinen Module unter `frame/` in Fachbereiche | 9 | 0 | fallow |
| Beiträge nach Maß einer Funktion in der Host-API | 11 | 0 | `plugins/define.ts` |
| Dateien des Rahmens, die eine neue Seite ändert | 2 (`pages.ts`, `MainPages.vue`) | 0 | Rezept `ansicht-im-hauptbereich.md` |

Gemessen nach jeder Stufe. Für den Nutzer soll sich bis Stufe 6 nichts Sichtbares ändern. Das hält so nicht: Feste Kern-Erweiterungen bekommen eine Zeile in Einstellungen › Erweiterungen (siehe „Offene Fragen“, Punkt 1).

## Umfang

Das kleinste Inkrement, das die Hypothese prüft, sind die Stufen 0 bis 2: die Grenze messen und einfrieren, das Ansichtsregister mit dem Ansichts-Vertrag bauen, dann Explorer und Kosten umziehen und eine Ansicht mit Zustand als Probe durch den Vertrag führen (das Terminal im Feld oder das Board). Die Probe darf scheitern; dann ändert sich der Vertrag, bevor Stufe 3 beginnt.

Nicht enthalten:

- Nutzer-Erweiterungen aus `extension.json`. Sie folgen später (Entscheidung 3). #289 ist seit dem 21.12.2026 gemergt; woran der Schritt jetzt hängt, ist offen.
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
3. **Erst Kern, dann Nutzer** (Luis, 24.12.2026). Das Modell entsteht an den Kern-Erweiterungen und gilt als `unstable`. Nutzer-Erweiterungen folgen nach #289. Nachtrag: #289 ist seit dem 21.12.2026 gemergt; der Auslöser ist neu zu bestimmen (siehe „Offene Fragen“). · betrifft Umfang
4. **Kein Umzug nach `features/`.** architecture/76 gilt weiter. Die Grenze entsteht über Zonen, nicht über Ordner. · betrifft A1
5. **Erweiterungen schreiben nur in Behälter des Hosts.** ADR 0021 gilt weiter. · betrifft A8
6. **Die Zuordnung von Stores und Composables ist eine gepflegte Liste** (Luis, 24.12.2026): Datei → Bereich oder Rahmen, von fallow gelesen. Keine Unterordner in `stores/` und `composables/`: Ein Umzug von rund 570 Dateien träfe jeden offenen Pull Request, aus demselben Grund wie in architecture/76. · betrifft A1, A13
7. ~~**Kein Clickdummy für die Stufen 0 bis 5** (Luis, 24.12.2026), weil sich dort kein Bildschirm ändert.~~ · zurückgenommen am 24.12.2026: Die Begründung stammte vom Autor des Plans und war falsch. Feste Kern-Erweiterungen bekommen eine Zeile in Einstellungen › Erweiterungen, ab Stufe 2 ändert sich also ein Bildschirm. G4 ist wieder offen, bis Punkt 1 der „Offenen Fragen“ entschieden ist. · betrifft A6

## Stufen

Vorschlag für den Schnitt. Tickets entstehen erst nach G5.

| Stufe | Inhalt | Anforderungen | Hängt an |
| --- | --- | --- | --- |
| 0 | Grenze messen und einfrieren: Zuordnung von Stores und Composables zu Bereich oder Rahmen; Zone für den Rahmen mit Erlaubnisliste der heutigen Importe; die Liste darf nur schrumpfen | A1, A13 | – |
| 1 | Ansichtsregister, `ViewHost` und Ansichts-Vertrag; `MainPages.vue` liest nur noch das Register | A3, A8, A9 | oberflaechen-architektur/02, /04 |
| 2 | Linke Leiste und Ribbon aus dem Register; Explorer und Kosten als feste Kern-Erweiterungen; Probe mit einer Ansicht mit Zustand (Terminal im Feld oder Board) gegen den Ansichts-Vertrag | A4, A6, A8 | Stufe 1 |
| 3 | Inhalte der Felder aus dem Register; `Content` wird offen | A10, A6 | Stufe 1, oberflaechen-architektur/03 |
| 4 | Statusleiste, Titelzeile und Überlagerungen als Beiträge je Region | A2 | Stufe 1 |
| 5 | Übrige Kernbereiche umziehen: Sessions und Workspace, Terminal, Board, Workflows, Arbeitsstände, Projektkarte, Einstellungen | A4, A11 | Stufen 2 bis 4 |
| 6 | Behälter nach Maß in Fähigkeiten der Bereiche; Ersetzen je Typ mit Anzeige und Wahl | A5, A7 | Stufe 5, #305 |
| 7 | Rezepte und `docs/architecture.md` nachführen; Erlaubnisliste aus Stufe 0 ist leer | A1, A12 | Stufe 6 |

Berührte Arbeit: #289 (Erweiterungs-Architektur, gemergt am 21.12.2026), #305 (Core Plugin Isolation, gemergt am 22.12.2026) und #277 (Tabs im Hauptbereich, gemergt am 23.12.2026) liegen in `main` und in der Basis dieses Plans. Stufe 1 wartet auf keinen von ihnen.

## Gates

Profil `komplex`, Einstieg in der Phase `loesung`; beides vom Nutzer bestätigt am 24.12.2026.

| Gate | Datum | Urteil | Wer | Beleg |
| --- | --- | --- | --- | --- |
| G1 | 2026-12-24 | offen | – | `review-plan problem`: Der Befund ist nachgezählt und trägt ([Bericht](../../../docs/review/plan-app-rahmen-als-huelle-2026-12-24.md)); die Entscheidung des Nutzers steht aus |
| G2 | 2026-12-24 | offen | – | `review-plan problem`: nicht erfüllt, zwei P0 (das Ziel misst Orte statt eines Ergebnisses; die Probe kann die Hypothese nicht widerlegen), [Bericht](../../../docs/review/plan-app-rahmen-als-huelle-2026-12-24.md) |
| G3 | 2026-12-24 | offen | – | `review-plan anforderungen`: nicht erfüllt, zwei P0 (Rahmen und Fachbereich nicht abgegrenzt; A4 widerspricht A6), [Bericht](../../../docs/review/plan-app-rahmen-als-huelle-2026-12-24.md) |
| G4 | 2026-12-24 | offen | – | Wieder geöffnet: Die Begründung für das Überspringen trug nicht (Entscheidung 7 zurückgenommen) |
| G5 | 2026-12-24 | offen | – | Abschnitt „Entwurf“; `review-quality-attributes plan` und ein ADR stehen aus |

## Offene Fragen

### Aus der Prüfung vom 24.12.2026

Der [Bericht](../../../docs/review/plan-app-rahmen-als-huelle-2026-12-24.md) nennt 4 Befunde P0, 10 P1 und 4 P2. In den Plan eingearbeitet sind nur Tatsachen: die Zählungen im Abschnitt „Problem“, der Stand von #277, #305 und #289 und das wieder geöffnete G4. Alles Weitere ist eine Entscheidung und steht hier.

Blockiert G2 und G3, entscheidet der Nutzer:

1. **Zeilen in Einstellungen › Erweiterungen** (A4 gegen A6): Eine feste Kern-Erweiterung bekommt dort eine Zeile mit dem Wort „fest“ (`extensions/core-entries.ts`). Ab Stufe 2 entstehen also sichtbare Zeilen. Entweder sie erscheinen (Ausnahme in A6, Eintrag in `docs/breaking-changes.md`, G4 neu bewerten) oder nicht (dann stimmt „wie Git“ in A4 nicht, und A5 braucht einen anderen Ort für „wer gilt“).
2. **Was zum Rahmen zählt** (A1, A4): `dialogs/`, `start/`, `setup/`, `search/`, `whiteboard/`, `agent-access/`, `outside-import/` und `extensions/` nennt A4 nicht, der Rahmen importiert sie aber. Dazu die Fachdateien, die schon in `components/frame/` und `frame/` liegen. Nötig ist eine Tabelle: jeder Ordner unter `components/` → Rahmen, feste Kern-Erweiterung, schaltbare Erweiterung oder gemeinsam.
3. **Probe, die widerlegen kann** (Hypothese): Die Probe darf heute den leichten Fall wählen (Board), und ihr Scheitern ändert nur den Vertrag. Festzulegen: das Terminal über Kachel, Feld und rechte Leiste; ob eine Bühne des Bereichs als Behälter nach Maß zählt; ob „ersetzter Bereich“ in der Hypothese bleibt und dann eine kleinste Ersetz-Probe in Stufe 2 bekommt.
4. **Ergebnis statt Ort** (Ziel): Alle sechs Messgrößen zählen Importe und Listen und lassen sich durch Verschieben auf 0 bringen. Nötig ist ein Ergebnis, etwa eine Probe-Erweiterung mit einer Ansicht und einem Bereich, deren Diff keine Datei des Rahmens und der Host-API berührt.

Für das Grilling (P1):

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
