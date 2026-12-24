import { useFileJumps } from '../composables/use-file-jumps'
import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import { paneIdOf, type PaneId } from '../../../shared/pane'
import {
  evenShares,
  neighbour,
  paneById,
  panes as panesOf,
  setShare,
  setShares,
  withoutResolvedContent,
  type Content,
  type Edge,
  type Layout,
  type LayoutNode,
  type NodePath
} from '../frame/layout'
import { paneShowing } from '../frame/pane-showing'
import { withRememberedTabs, type RememberedFacts } from '../frame/tab-memory'
import { edgeDropBox, moveToEdge, splitAtEdge, type DropTarget } from '../frame/edge-drop'
import type { StoredTabs } from '../../../shared/contract/stored-tabs'
import {
  advance,
  arrangementOf,
  fileOf,
  heldLayoutsOf,
  leftContents,
  mountedLayoutsOf,
  readingOf,
  terminalOf,
  type Frame,
  type NavigationStep
} from '../frame/main-view'
import { activePaneOf, layoutOf, viaOf } from '../frame/view-reducer'
import { overviewWorktreeOf, worktreeHereOf } from '../frame/worktree-here'
import { pageOf, pluginPageRuns, type ReleaseList, type SimplePage } from '../frame/pages'
import { createViewTransitions } from '../frame/view-transitions'
import type { LineTarget } from '../preview/line-target'
import type { View } from '../frame/view-history'
import { frontView, initialTabs, type Tabs } from '../frame/tabs'
import { useTabWays } from './view-tabs'
import { arrange, sideFor } from '../sessions/split-view'
import { useNavigationGuards } from './leave-guards'
import { usePluginRegisterStore } from './plugin-register'
import type { SessionId } from '../../../shared/brands'

export type { DropTarget } from '../frame/edge-drop'

/**
 * Was sich im Hauptbereich geändert hat: die Ansicht vorher und nachher und die Inhalte, die das Fenster verlassen
 * haben, also in keinem Tab und unter keinem Overlay mehr stehen (app-rahmen/92).
 */
export interface ViewChange {
  before: View
  after: View
  left: readonly Content[]
  /** Eine bewusst veränderte Anordnung darf einen Teilstand der Wiederherstellung ersetzen. */
  arrangementEdited: boolean
  /** Die Tabs vorher und nachher: Der Verlauf je Tab (app-rahmen/96) unterscheidet so einen Wechsel des Tabs. */
  tabs: { before: Tabs; after: Tabs }
  /** Ein Workspace kam in seinen Tab (`switchWorkspace`): Davor und danach sind Einträge in dessen Verlauf. */
  workspace?: true
}

/**
 * Was der Hauptbereich zeigt (user-interface/02): die eine `View` dieses Fensters.
 * Alles andere liest sie hier ab. `navigate` und `switchWorkspace` planen eine Änderung:
 * erst rechnet der Reducer (`advance` in `main-view.ts`), dann fragen die
 * Wächter, falls ein Feld mit Ungespeichertem geht, dann steht der neue Stand,
 * und zuletzt hören Eintritt und Austritt davon (`onNavigated`). Eine offene
 * Ansicht ist eine Anordnung von Feldern (`layout.ts`); die IDs neuer Felder
 * zählt dieser Store hoch.
 */
export const useViewStore = defineStore('view', () => {
  /** Die Tabs des Fensters (app-rahmen/91); der Hauptbereich zeigt die `View` des vorderen. */
  const tabs = shallowRef<Tabs>(initialTabs())
  const view = computed<View>(() => frontView(tabs.value))
  /** Über dieser Randzone schwebt gerade etwas, das man zieht. Noch ist nichts geteilt. */
  const hovering = ref<DropTarget>()
  /**
   * Ein Teiler wird gerade gezogen. Solange passen die Terminals ihre Größe nur
   * gedrosselt an, damit die PTY nicht bei jedem Pixel eine neue bekommt.
   */
  const dividerMoving = ref(false)
  /**
   * Das Feld, das den ganzen Hauptbereich füllt (app-rahmen/42). Nur die Oberfläche
   * des Fensters: nicht in `View`, also weder im Verlauf noch in `layouts.json`.
   */
  const maximized = ref<PaneId>()
  /** Wie groß der Hauptbereich zuletzt war (`LayoutArea.vue`); 0 × 0, bis er gemessen ist. */
  const viewport = shallowRef({ width: 0, height: 0 })
  /**
   * Zählt jedes Wiederherstellen durch Zurück und Vor (app-rahmen/44): Danach
   * rollt der Hauptbereich das aktive Feld ins Bild, auch wenn es dieselbe ID hat.
   */
  const restorations = ref(0)
  /** Ein verschobenes Feld kommt auch dann ins Bild, wenn es aktiv blieb. */
  const paneMoves = ref(0)
  /** Wie viele Feld-IDs dieses Fensters schon vergeben hat: Keine kommt zweimal. */
  let paneCount = 0
  /**
   * Sprünge zur Zeile je Feld (terminal/60), bis die Vorschau sie ausführt
   * oder verwirft (`takeJump`). Nur die Oberfläche des Augenblicks wie die
   * Schreibmarke: nicht im Inhalt des Feldes und nicht in `View`, also weder
   * im Verlauf noch in `layouts.json`, und kein Wechsel der Ansicht.
   */
  const { queueJump, jumpOf, takeJump, dropStaleJumps } = useFileJumps()
  /** Wer nach jedem Wechsel Eintritt und Austritt behandelt (Terminals, Board, Verlauf). */
  const listeners = new Set<(change: ViewChange) => void>()

  const frameNow = (): Frame => ({ tabs: tabs.value, maximized: maximized.value, paneCount })

  /** Setzt den neuen Stand, an der einen Stelle; hat sich ein Tab oder die Ansicht geändert, hören die Zuhörer davon. */
  function commit(after: Frame, workspace = false, edited = true): void {
    const before = frameNow()
    tabs.value = after.tabs
    maximized.value = after.maximized
    paneCount = after.paneCount
    if (!workspace && after.tabs === before.tabs) return
    dropStaleJumps(heldLayoutsOf(after).flatMap(panesOf))
    const change = {
      before: frontView(before.tabs),
      after: frontView(after.tabs),
      left: leftContents(heldLayoutsOf(before), heldLayoutsOf(after)),
      arrangementEdited: edited && arrangementOf(before) !== arrangementOf(after),
      tabs: { before: before.tabs, after: after.tabs },
      ...(workspace && { workspace: true as const })
    }
    for (const listener of [...listeners]) listener(change)
  }

  const { navigate, switchWorkspace } = createViewTransitions({
    frameNow,
    commit,
    guards: useNavigationGuards(),
    restored: () => {
      restorations.value += 1
    },
    moved: () => {
      paneMoves.value += 1
    }
  })

  /** Meldet einen Zuhörer an, der nach jedem Wechsel läuft; zurück kommt die Abmeldung. */
  function onNavigated(listener: (change: ViewChange) => void): () => void {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }

  /** Die Wege der Tabs (`view-tabs.ts`); was die Leiste liest und auslöst, gibt der Store so weiter. */
  const { editTab, ...tabWays } = useTabWays({ tabs, navigate, freshPane: () => paneIdOf(++paneCount) })
  const { frontTab: front, arrangementTab, refreshHidden } = tabWays
  /** Die Anordnung des vorderen Tabs. */
  const layout = computed(() => layoutOf(view.value))
  /** Die Anordnung des Workspace: im vorderen Workspace-Tab oder im zuletzt benutzten dahinter. */
  const arrangement = computed(() => arrangementOf(frameNow()))
  /** Die Felder der Anordnung des Workspace, auch wenn sie gerade nicht zu sehen ist. */
  const arrangementPanes = computed(() => (arrangement.value ? panesOf(arrangement.value) : []))
  /** Die montierten Felder: Ihre Dateien und Canvas leben, auch hinter einer Seite. */
  const retainedPanes = computed(() => mountedLayoutsOf(frameNow()).flatMap(panesOf))
  const isPaneLocked = (pane: PaneId | undefined): boolean =>
    pane !== undefined && retainedPanes.value.some((entry) => entry.id === pane && entry.locked)

  function setPaneLocked(pane: PaneId, locked: boolean): void {
    void navigate({ type: 'lock-pane', pane, locked })
  }
  /** Die Sessions in der Anordnung des Fensters: Ihre Kacheln zeigen „in der Anordnung“. */
  const sessionsInArrangement = computed(
    () => new Set(arrangementPanes.value.flatMap(({ content }) => (content?.kind === 'session' ? content.id : [])))
  )

  /**
   * Die gemerkten Tabs der Umgebung stehen bereit (`layouts.json`, app-rahmen/95), mit neuen IDs: Zeigt das Fenster
   * noch nur das Raster, ersetzen sie es, sonst kommen sie dahinter (`withRememberedTabs`). Eintritt und Austritt
   * hören davon wie von einem Wechsel, ohne dass die Anordnung als bewusst geändert gilt. `true`: Etwas Gemerktes fiel
   * weg.
   */
  function offerRemembered(stored: StoredTabs, facts: RememberedFacts): boolean {
    const { frame, dropped } = withRememberedTabs(frameNow(), stored, facts)
    commit(frame, false, false)
    return dropped
  }
  /** Alle Felder in Lesereihenfolge; ohne Anordnung keins. */
  const panes = computed(() => (layout.value ? panesOf(layout.value) : []))
  /** Das Feld mit der Tastatur. */
  const activePane = computed<PaneId | undefined>(() => layout.value?.active)
  /** Das aktive Feld mit seinem Inhalt. */
  const active = computed(() => activePaneOf(view.value))
  /** Mehr als ein Feld: Jedes hat ein ✕, das aktive ist hervorgehoben. */
  const isSplit = computed(() => panes.value.length > 1)
  /** Die Session im Terminal des aktiven Feldes. */
  const activeTerminal = computed(() => terminalOf(active.value?.content))
  /** Die Session in der Leseansicht des aktiven Feldes. */
  const activeReading = computed(() => readingOf(active.value?.content))
  /** Die Datei im aktiven Feld, relativ zur Umgebung. */
  const activeFile = computed(() => fileOf(active.value?.content))
  /** Die Sessions, deren Terminal in einem Feld steht. */
  const terminalIds = computed(() => panes.value.flatMap(({ content }) => terminalOf(content) ?? []))
  /** Der Hauptbereich zeigt die neue Session, die noch keine ID hat. */
  const newSessionShown = computed(() => view.value.kind === 'starting')
  /** Die Seite statt des Rasters (`pages.ts`): Archiv, Beendete, Features oder Board; nicht unter einem Vollbild. */
  const page = computed(() => pageOf(view.value))
  /** Der gezeigte Worktree, auch unter dem Diff aus seiner Ansicht; `path` `null` heißt Hauptordner (worktree-management/09, 30). */
  const worktree = computed(() => worktreeHereOf(view.value))
  /** Derselbe Worktree, auch hinter einem Overlay: was die Übersicht zeigt (worktree-management/30). */
  const overviewWorktree = computed(() => overviewWorktreeOf(view.value))
  /** Features oder Board, auch unter einem Vollbild. */
  const workflowView = computed(() => viaOf(view.value)?.kind)
  /** Das geöffnete Epic (workflow-board/49): in der Übersicht seine Seite, im Board der Rückweg dorthin. */
  const epic = computed(() => viaOf(view.value)?.epic)
  /** Die Ansicht „Releases“ des Feature Backlogs (releases/04): ihre Liste und die Datei des offenen Releases. */
  const releasePlace = computed<{ list: ReleaseList; fileName: string | undefined } | undefined>(() => {
    const via = viaOf(view.value)
    return via?.kind === 'features' && via.releases ? { list: via.releases, fileName: via.release } : undefined
  })

  /** Was das Feld zeigt. */
  function contentOf(pane: PaneId | undefined): Content | undefined {
    return pane === undefined || !layout.value ? undefined : paneById(layout.value, pane)?.content
  }

  /**
   * Ob das Feld ein ✕ „Feld schließen“ hat: in einer Teilung immer, allein im
   * Vollbild, wenn es etwas zeigt (es bleibt leer stehen), sonst eine Shell
   * oder ein Overlay.
   */
  function canClosePane(pane: PaneId | undefined): boolean {
    if (pane === undefined) return false
    const content = contentOf(pane)
    const now = view.value
    if (isSplit.value || (now.kind === 'open' && now.overlay)) return true
    return content !== undefined
  }

  /**
   * Das Feld des vorderen Tabs mit dem Terminal der Session: wo es gerade gezeigt wird. Wo es sein Zuhause hat, auch
   * in einem Tab dahinter, sagt `paneOfTerminal` (app-rahmen/94).
   */
  function shownPaneOfTerminal(sessionId: SessionId): PaneId | undefined {
    return panes.value.find(({ content }) => terminalOf(content) === sessionId)?.id
  }

  /** Ob das Terminal der Session die Tastatur bekommt: wenn es im aktiven Feld des vorderen Tabs steht. */
  function hasKeys(sessionId: SessionId): boolean {
    return activeTerminal.value === sessionId
  }

  /** Das aktive Feld füllt den Hauptbereich, oder die Anordnung ist wieder da. Mit nur einem Feld geschieht nichts. */
  function toggleMaximized(pane: PaneId | undefined = activePane.value): void {
    if (maximized.value !== undefined) maximized.value = undefined
    else if (isSplit.value && pane !== undefined) {
      activate(pane)
      maximized.value = pane
    }
  }

  /** Stellt die Anordnung wieder her; `true`, wenn etwas vergrößert war (für Esc). */
  function restore(): boolean {
    const was = maximized.value !== undefined
    maximized.value = undefined
    return was
  }

  /** Ein Klick in ein Feld macht es aktiv. Ohne Feld geschieht nichts. */
  function activate(pane: PaneId | undefined): void {
    if (pane !== undefined) void navigate({ type: 'activate', pane })
  }

  /**
   * Das Nachbarfeld in Richtung `edge` wird aktiv (app-rahmen/41). Ohne Nachbarn
   * geschieht nichts. Ein vergrößertes Feld stellt dabei die Anordnung wieder her:
   * Das Vergrößern endet, sobald ein anderes Feld aktiv wird (`advance`).
   */
  function activateNeighbour(edge: Edge): void {
    const now = layout.value
    if (!now) return
    const size = viewport.value
    const boxes = size.width && size.height ? arrange(now.root, size).panes : undefined
    activate(neighbour(now, now.active, edge, boxes))
  }

  /** Die Anordnung ändert sich ohne neues Feld, etwa am Teiler: kein Weg, der fragt. */
  function changeLayout(change: (layout: Layout) => Layout): void {
    commit(advance(frameNow(), { type: 'reshape', change }))
  }

  /**
   * Der Teiler `index` der Teilung unter `path` steht jetzt bei `position`
   * Prozent ihrer Größe; kein Kind wird kleiner als `min` Prozent.
   */
  function moveDivider(path: NodePath, index: number, position: number, min: (node: LayoutNode) => number): void {
    changeLayout((now) => setShare(now, path, index, position, min))
  }

  /** Die Teilung unter `path` übernimmt die gezeichneten Anteile, bevor ein Teiler sie ändert. */
  function takeShares(path: NodePath, shares: readonly number[]): void {
    changeLayout((now) => setShares(now, path, shares))
  }

  function setDividerMoving(moving: boolean): void {
    dividerMoving.value = moving
  }

  /** Der Hauptbereich hat seine Größe gemessen. */
  function measured(size: { width: number; height: number }): void {
    viewport.value = size
  }

  /**
   * Öffnet `content` ohne zu ersetzen (terminal/35): Steht ein Workspace-Tab vorn, ein neues Feld rechts neben dem
   * aktiven oder, wenn dort kein Platz ist, darunter (`sideFor`); sonst im losen Tab (Entscheidung 22). Steht es
   * schon in einem Tab, kommt dieser nach vorn.
   */
  function open(content: Content): Promise<boolean> {
    return navigate({ type: 'open', content, edge: side() })
  }

  /** `content` allein, im losen Tab (Kachel, Baum, Explorer); steht es schon in einem Tab, kommt dieser nach vorn. */
  function showAlone(content: Content): Promise<boolean> {
    return navigate({ type: 'show', content })
  }

  /** Im losen Tab mit dem ganzen Platz; ✕ oder Esc führen dorthin zurück, wo es geöffnet wurde (`openOverlay`). */
  function showOverlay(content: Content): Promise<boolean> {
    return navigate({ type: 'overlay', content })
  }

  /** Schließt das Overlay mit dem Feld `pane`; `true`, wenn es offen war (für Esc). */
  function closeOverlay(pane: PaneId): boolean {
    const now = view.value
    if (now.kind !== 'open' || !now.overlay || now.layout.active !== pane) return false
    void navigate({ type: 'close-pane', pane: now.layout.active })
    return true
  }

  /** Die Seite, an der ein neues Feld neben dem aktiven entsteht, auch im Workspace dahinter; ohne Anordnung rechts. */
  function side(): Edge {
    const now = layout.value ?? arrangement.value
    return now ? sideFor(now, viewport.value) : 'right'
  }

  /**
   * Zeigt die Datei im Hauptbereich (Explorer, Cmd+P, Board): in ihrem Feld, auch in einem Tab dahinter, mit
   * Workspace-Tab vorn in einem neuen (terminal/35), sonst im losen Tab, dessen Inhalt sie ersetzt (Entscheidung 22).
   * Das Versprechen bleibt für Aufrufer, die danach den Fokus setzen. Mit `target` springt das Feld der Datei zu
   * dieser Zeile (terminal/60), auch wenn es sie schon zeigt; jeder Aufruf ist ein neuer Sprung.
   */
  async function showFile(path: string, target?: LineTarget): Promise<void> {
    const shown = await open({ kind: 'file', path })
    if (shown && target) jumpTo(path, target)
  }

  /**
   * Ein Pfad aus der Ausgabe eines Terminals (terminal/59): Zeigt der lose Tab eine Session oder ein Terminal allein,
   * kommt die Datei daneben wie bei „Daneben öffnen“; das Terminal bleibt sichtbar, der Tab wird zum Workspace-Tab.
   * Sonst wie `showFile`.
   */
  async function showFileFromTerminal(path: string, target?: LineTarget): Promise<void> {
    const alone = front.value?.kind === 'loose' ? active.value?.content : undefined
    if (alone === undefined || alone.kind === 'file') return showFile(path, target)
    const shown = await navigate({ type: 'split', edge: side(), content: { kind: 'file', path } })
    if (shown && target) jumpTo(path, target)
  }

  /** Das Feld, das die Datei zeigt (zuerst das aktive), springt zu `target`. */
  function jumpTo(path: string, target: LineTarget): void {
    const pane = activeFile.value === path ? activePane.value : tabWays.paneOfFile(path)
    if (pane !== undefined) queueJump(pane, path, target)
  }

  /**
   * „Rechts daneben öffnen“ und „Darunter öffnen“: die Datei im neuen Feld neben
   * dem aktiven, ohne zu ziehen (U20). Zeigt der Hauptbereich nichts, öffnet sie
   * sich dort. Mit `target` springt das neue Feld zu dieser Zeile, wie bei
   * `showFile` (suche/06: Mod+Enter auf einer Fundstelle).
   */
  function showFileBeside(path: string, edge: Edge = 'right', target?: LineTarget): void {
    const content: Content = { kind: 'file', path }
    if (!layout.value && !arrangement.value) return void showFile(path, target)
    const shown = navigate({ type: 'split', edge, content })
    if (target) void shown.then((done) => done && jumpTo(path, target))
  }

  /**
   * Ein neues Feld an der Seite `edge` des Feldes `pane` oder, mit `'root'`, am
   * äußeren Rand, mit `content` oder leer (terminal/56). Es wird aktiv. Gibt
   * seine ID, oder `undefined`, wenn keins entstand (kein solches Feld, keine
   * offene Anordnung, oder `content` stand schon in einem Feld).
   */
  function splitAt(target: DropTarget, content?: Content): PaneId | undefined {
    const before = new Set(panes.value.map(({ id }) => id))
    void navigate(splitAtEdge(target, content))
    const pane = activePane.value
    return pane !== undefined && !before.has(pane) ? pane : undefined
  }

  /** Teilt ein Feld aus seinem Menü oder per Kürzel. */
  function splitPane(edge: 'right' | 'bottom', pane = activePane.value): void {
    if (pane === undefined) return
    void navigate({ type: 'split', pane, edge })
  }

  /** Loslassen einer Datei in einer Randzone: im neuen Feld an dieser Seite. */
  function showFileAt(target: DropTarget, path: string): void {
    splitAt(target, { kind: 'file', path })
  }

  /** Eine Auswahl aus einem freien Feld darf nur dieses Feld befüllen; was in einem anderen Tab steht, nicht. */
  function fillPane(pane: PaneId, content: Content, stillWanted = (): boolean => true): Promise<boolean> {
    const owner = restorations.value
    const valid = (): boolean => {
      if (restorations.value !== owner || !stillWanted()) return false
      const slot = arrangement.value && paneById(arrangement.value, pane)
      return !!slot && !slot.content && !slot.locked
    }
    const now = arrangement.value
    if (!now || !valid()) return Promise.resolve(false)
    const existing = paneShowing(now, content)
    if (existing) return navigate({ type: 'activate', pane: existing.id }, { valid })
    // Steht der Inhalt in einem anderen Tab, bleibt er dort (ein Zuhause, app-rahmen/94): Das freie Feld bleibt frei.
    if (tabWays.homeOf(content) !== undefined) return Promise.resolve(false)
    return navigate(
      [
        { type: 'replace', pane, content },
        { type: 'activate', pane }
      ],
      { valid }
    )
  }

  /**
   * Schließt die Felder mit gelöschten Dateien, ohne zu fragen: Die Rückfrage
   * zum Löschen hat Ungespeichertes schon genannt (dateien/24). Bleibt kein
   * Feld, bleibt der Workspace-Tab leer, ein loser Tab geht zurück (`drop-pane`).
   */
  function closeDeletedFiles(gone: (path: string) => boolean): void {
    refreshHidden((content) => (content.kind === 'file' && gone(content.path) ? undefined : content))
    const deleted = panes.value.filter(({ content }) => content?.kind === 'file' && gone(content.path))
    if (!deleted.length) return
    if (keepMissing(deleted.map(({ id }) => id))) return
    const steps: NavigationStep[] = deleted.map(({ id }) => ({ type: 'drop-pane', pane: id }))
    void navigate(steps, { ask: false })
  }

  /**
   * Eine automatisch verschwundene Ressource lässt einen dauerhaften Platz frei: je Feld im Tab, der es hält, auch
   * einem dahinter. `true`: Jedes Feld steht in einer dauerhaften Anordnung und bleibt leer stehen.
   */
  function keepMissing(panes: readonly PaneId[]): boolean {
    const homes = panes.map((pane) =>
      tabs.value.list.find(({ view }) => !!layoutOf(view) && !!paneById(layoutOf(view)!, pane))
    )
    if (!homes.every((tab) => !!tab && layoutOf(tab.view)?.durable)) return false
    for (const [at, tab] of homes.entries()) {
      const pane = panes[at]!
      if (tab!.id === front.value?.id) changeLayout((now) => withoutResolvedContent(now, pane))
      else
        editTab(tab!.id, (shown) =>
          shown.kind === 'open' ? { ...shown, layout: withoutResolvedContent(shown.layout, pane) } : shown
        )
    }
    return true
  }

  /** Eine gespeicherte Ansicht behält auch in freier Aufteilung ihre Plätze; ohne `tab` die des Workspace. */
  function retainWorkspaceSlots(tab = arrangementTab.value?.id): void {
    const durable = (layout: Layout): Layout => (layout.durable ? layout : { ...layout, durable: true })
    if (tab === undefined) return
    if (tab !== front.value?.id)
      editTab(tab, (shown) => (shown.kind === 'open' ? { ...shown, layout: durable(shown.layout) } : shown))
    else changeLayout(durable)
    restorations.value += 1
  }

  /**
   * Zeigt die Seite einer laufenden Kern-Erweiterung beim Namen (erweiterungen/36, etwa `studio` aus dem Kern) im
   * losen Tab. Läuft die Erweiterung nicht oder fehlt sie, `false`, und nichts ändert sich.
   */
  async function navigatePluginPage(name: string): Promise<boolean> {
    if (!pluginPageRuns(name, usePluginRegisterStore().running)) return false
    return navigate({ type: 'page', kind: name as SimplePage })
  }

  /** Etwas schwebt über einer Randzone, oder mit `undefined` nicht mehr. */
  function hover(target: DropTarget | undefined): void {
    hovering.value = target
  }

  return {
    /** Nur zum Lesen: Ändern geht über `navigate` oder `switchWorkspace`. */
    view: computed(() => view.value),
    /** Nur zum Lesen: Die Tabs ändern sich über `navigate` und die Wege der Tabs darunter (app-rahmen/91, 92). */
    tabs: computed(() => tabs.value),
    ...tabWays,
    navigate,
    navigatePluginPage,
    switchWorkspace,
    onNavigated,
    /** Nur zum Lesen: Ändern geht über `navigate`. */
    restorations: computed(() => restorations.value),
    paneMoves: computed(() => paneMoves.value),
    layout,
    arrangement,
    arrangementPanes,
    retainedPanes,
    isPaneLocked,
    setPaneLocked,
    sessionsInArrangement,
    offerRemembered,
    panes,
    activePane,
    active,
    isSplit,
    activeTerminal,
    activeReading,
    activeFile,
    terminalIds,
    newSessionShown,
    page,
    worktree,
    overviewWorktree,
    workflowView,
    epic,
    releasePlace,
    /** Nur zum Lesen: Ändern geht über `hover`. */
    hovering: computed(() => hovering.value),
    contentOf,
    canClosePane,
    shownPaneOfTerminal,
    hasKeys,
    activate,
    activateNeighbour,
    open,
    showAlone,
    showOverlay,
    closeOverlay,
    showFile,
    showFileFromTerminal,
    queueJump,
    jumpOf,
    takeJump,
    showFileBeside,
    showFileAt,
    fillPane,
    splitAt,
    previewEdge: (target: DropTarget, moved?: PaneId, content?: Content) =>
      edgeDropBox(
        frameNow(),
        moved === undefined ? splitAtEdge(target, content) : moveToEdge(target, moved),
        viewport.value
      ),
    splitPane,
    closeDeletedFiles,
    keepMissing,
    retainWorkspaceSlots,
    side,
    measured,
    /** Nur zum Lesen: Ändern gehen `toggleMaximized` und `restore`. */
    maximized: computed(() => maximized.value),
    toggleMaximized,
    restore,
    /** Nur zum Lesen: Ändern geht über `setDividerMoving`. */
    dividerMoving: computed(() => dividerMoving.value),
    balancePanes: () => changeLayout(evenShares),
    moveDivider,
    takeShares,
    setDividerMoving,
    hover
  }
})
