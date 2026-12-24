/**
 * Was ein Agent dem Nutzer zeigen darf, auf denselben Wegen wie der Nutzer selbst (agenten-zugriff/10): Ziel prüfen,
 * nennen und öffnen. `quietly` ist der Wechsel ohne den Nutzer: Er hängt nichts an, geht in kein anderes Fenster und
 * nimmt keine Tastatur; mit `byUser` (Klick auf „Öffnen“) gilt der volle Weg des Nutzers.
 */
import type { OpeningAction, SteerAnswer } from '../../../shared/agent-api/steering'
import type { SessionId } from '../../../shared/brands'
import { sameWorktree, showsPage, steeredPage, viewLabel, type BoardTitles } from '../agent-access/steering-view'
import { terminalOf } from '../frame/main-view'
import { contentsOf, type View } from '../frame/view-history'
import { titleOf } from '../sessions/status'
import { useNativeChatStore } from '../stores/native-chat'
import { usePluginRegisterStore } from '../stores/plugin-register'
import { useSessionsStore } from '../stores/sessions'
import { isReadOnly, useTerminalsStore } from '../stores/terminals'
import { useViewHistoryStore } from '../stores/view-history'
import { useViewOpenStore } from '../stores/view-open'
import { useViewStore } from '../stores/view'
import { useWorkflowNavigationStore } from '../stores/workflow-navigation'
import { useWorkflowStateStore } from '../stores/workflow-state'
import { useWorktreesStore } from '../stores/worktrees'
import { pluginPageRuns } from '../frame/pages'
import { useMessages } from './use-i18n'
import { useOpenFile } from './use-open-file'
import { usePageExists } from './use-page-exists'
import { useShowAlone } from './use-show-alone'
import { useTabNames } from './use-tab-names'

type Of<K extends OpeningAction['kind']> = Extract<OpeningAction, { kind: K }>
type Page = NonNullable<ReturnType<typeof steeredPage>>

/** Der Name einer Ansicht, mit den Titeln des Boards. */
function useViewLabel(): (view: View) => string {
  const board = useWorkflowStateStore()
  const names = useTabNames()
  const t = useMessages()
  const titles: BoardTitles = {
    feature: (id) => board.features.find((one) => one.id === id)?.title ?? id,
    epic: (id) => board.config?.epics.find((one) => one.id === id)?.title ?? id
  }
  return (view) => viewLabel(view, t.value, names, titles)
}

/** Je Art der Aktion: ob es das Ziel gibt, ob es schon zu sehen ist, sein Name und der Weg dorthin. */
interface Opener<A extends OpeningAction> {
  exists(action: A): boolean
  shown(action: A): boolean
  label(action: A): string
  /** Zeigen hieße mehr als zeigen: Es hinge eine Session an, ginge in ein anderes Fenster oder schickte etwas ab. */
  needsUser?(action: A): boolean
  open(action: A, byUser: boolean): Promise<unknown>
}

function usePageOpener(): Opener<Of<'view'>> {
  const view = useViewStore()
  const navigation = useWorkflowNavigationStore()
  const board = useWorkflowStateStore()
  const worktrees = useWorktreesStore()
  const plugins = usePluginRegisterStore()
  const pages = usePageExists()
  const labelOf = useViewLabel()

  /** Die Seite mit dem Pfad des Worktrees, wie die App ihn schreibt. */
  function pageFor(action: Of<'view'>): Page | undefined {
    const page = steeredPage(action)
    if (page?.kind !== 'worktree' || page.path === null) return page
    const named = page.path
    const known = worktrees.worktrees.find(({ path }) => sameWorktree(path, named))
    return known && { kind: 'worktree', path: known.path }
  }
  const go: { [K in Page['kind']]?: (page: Extract<Page, { kind: K }>) => unknown } = {
    board: ({ feature }) => navigation.showBoard(feature),
    features: ({ epic }) => (epic === undefined ? navigation.showFeatures() : navigation.showEpic(epic)),
    review: ({ path }) => navigation.openReview(path),
    worktree: ({ path }) => view.navigate({ type: 'worktree', path }),
    grid: () => view.navigate({ type: 'grid' }),
    costs: () => view.navigate({ type: 'costs' }),
    workflows: () => view.navigate({ type: 'workflows' })
  }
  return {
    exists(action) {
      const page = pageFor(action)
      if (!page) return false
      if (action.view === 'page') return pluginPageRuns(page.kind, plugins.running)
      if (page.kind === 'review') return board.tickets.some(({ path }) => path === page.path)
      return pages.exists(page)
    },
    shown(action) {
      const page = pageFor(action)
      return !!page && showsPage(view.view, page)
    },
    label(action) {
      const page = pageFor(action)
      return page ? labelOf(page) : ''
    },
    async open(action) {
      const page = pageFor(action)
      if (!page) return false
      const step = go[page.kind] as ((page: Page) => unknown) | undefined
      if (step) return step(page)
      if (action.view === 'page') return view.navigatePluginPage(page.kind)
      return view.navigate({ type: 'page', kind: action.view as 'archive' })
    }
  }
}

function useContentOpeners() {
  const view = useViewStore()
  const viewOpen = useViewOpenStore()
  const board = useWorkflowStateStore()
  const navigation = useWorkflowNavigationStore()
  const sessions = useSessionsStore()
  const terminals = useTerminalsStore()
  const chats = useNativeChatStore()
  const openFile = useOpenFile()
  const { openSession } = useShowAlone()
  const t = useMessages()

  const sessionOf = (id: SessionId) => sessions.sessions?.find((one) => one.id === id)
  /** Ihr Terminal hängt in diesem Fenster noch nicht; ein Feld mit ihr hinge es an oder ginge in ein anderes Fenster. */
  function attaches(id: SessionId): boolean {
    const session = sessionOf(id)
    return !session || (!isReadOnly(session) && !terminals.openIds.includes(id))
  }

  const file: Opener<Of<'file'>> = {
    // Dass es die Datei gibt, hat der Hauptprozess geprüft.
    exists: () => true,
    shown: ({ file: path, line }) => line === undefined && view.activeFile === path,
    label: ({ file: path }) => `${t.value.sidebar.pageContext.pages.file} · ${path}`,
    open: ({ file: path, line }, byUser) =>
      byUser
        ? openFile(path, line === undefined ? undefined : { line })
        : viewOpen.showFile(path, line === undefined ? undefined : { line, background: true })
  }
  const session: Opener<Of<'session'>> = {
    exists: ({ session: id }) => sessionOf(id) !== undefined,
    shown: ({ session: id }) => view.activeTerminal === id || view.activeReading === id,
    label({ session: id }) {
      const found = sessionOf(id)
      return `${t.value.sidebar.pageContext.pages.session}${found ? ` · ${titleOf(found)}` : ''}`
    },
    needsUser: ({ session: id }) => attaches(id) || chats.sendsOnOpen(id),
    async open({ session: id }, byUser) {
      const found = sessionOf(id)
      if (!found) return false
      if (byUser) return openSession(found)
      return viewOpen.showAlone({ kind: 'session', id, reading: isReadOnly(found) })
    }
  }
  const ticket: Opener<Of<'ticket'>> = {
    exists: ({ ticket: path }) => board.tickets.some((one) => one.path === path),
    shown: ({ ticket: path }) => view.page === 'board' && board.ticketPath === path,
    label({ ticket: path }) {
      const found = board.tickets.find((one) => one.path === path)
      return `${t.value.agentAccess.suggestion.ticket} · ${found?.title ?? path}`
    },
    open: async ({ ticket: path }) => navigation.openTicket(path)
  }
  return { file, session, ticket, attaches }
}

/** Zurück wie der Knopf der Titelzeile; die Einstellungen davor zählen nicht, ein Aufrufer öffnet sie nie. */
function useBackOpener(attaches: (id: SessionId) => boolean): Opener<Of<'back'>> {
  const history = useViewHistoryStore()
  const labelOf = useViewLabel()
  const target = (): View | undefined => (history.previous?.kind === 'settings' ? undefined : history.previous)
  return {
    exists: () => target() !== undefined,
    shown: () => false,
    label() {
      const view = target()
      return view ? labelOf(view) : ''
    },
    needsUser() {
      const view = target()
      return (
        !!view &&
        contentsOf(view).some((content) => {
          const id = terminalOf(content)
          return id !== undefined && attaches(id)
        })
      )
    },
    open: () => history.back()
  }
}

export function useSteeredViews() {
  const { attaches, ...contents } = useContentOpeners()
  const openers = { view: usePageOpener(), ...contents, back: useBackOpener(attaches) }
  const opener = (action: OpeningAction) => openers[action.kind] as Opener<OpeningAction>

  /** Öffnet das Ziel; kam der Wechsel nicht zustande, etwa weil es gerade verschwand, gilt es als nicht gefunden. */
  async function open(action: OpeningAction, byUser: boolean): Promise<SteerAnswer> {
    if (!opener(action).exists(action)) return missing(action)
    return (await opener(action).open(action, byUser)) === false ? missing(action) : 'shown'
  }
  const missing = (action: OpeningAction): SteerAnswer => (action.kind === 'back' ? 'no-previous-view' : 'not-found')

  return {
    open,
    missing,
    exists: (action: OpeningAction) => opener(action).exists(action),
    shown: (action: OpeningAction) => opener(action).shown(action),
    label: (action: OpeningAction) => opener(action).label(action),
    needsUser: (action: OpeningAction) => opener(action).needsUser?.(action) ?? false
  }
}
