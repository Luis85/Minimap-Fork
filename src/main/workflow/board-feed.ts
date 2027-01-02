/**
 * Der Dienst hinter dem Port „Dem Board folgen“ (`ports/board-feed.ts`, workflow-board/71), je Umgebung. Die Wächter
 * teilen sich alle (`watch.ts`); gelesen wird je Zuhörer, mit den Dateien, wie sein Aufrufer sie sieht. Schließt die
 * Umgebung, enden alle, und mit dem letzten Zuhörer die Wächter.
 */
import { isOwner } from '../../shared/agent-api/caller'
import type { AbsolutePath } from '../../shared/brands'
import { samePath, type PathPlatform } from '../../shared/path-containment'
import { boardChange, type BoardChange } from '../../shared/workflow/board-change'
import type { WorkflowSnapshot } from '../../shared/workflow/model'
import { createFeed, createFeedSet, type FeedTouch, type OwnedFeed } from '../page/feed'
import type { BoardConfig } from '../ports/board-config'
import type { BoardFeed } from '../ports/board-feed'
import type { Connection } from '../ports/connection'
import { agentView } from '../ports/data-folder'
import type { Disposable } from '../ports/disposable'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { Feed } from '../ports/feed'
import type { ServiceViewer, SharedService } from '../ports/environment-services'
import type { Logger } from '../ports/logger'
import type { WindowRegistry } from '../ports/window-registry'
import { withoutClosedLinks } from './agent-board'
import type { Board } from './board'
import { folderSeenBy, localTemplates, revisedConfig, workflowConfigOf } from './follow'
import { sameWorkflow } from './same-workflow'
import { readTemplateLists } from './templates'
import { COLLECT_MS } from './watch'

/** So lange darf ein Stand höchstens zurückgehalten werden, während sich ständig etwas ändert. */
const HOLD_MS = 1_000

interface BoardReadParts {
  board: Pick<Board, 'read' | 'reviewSince' | 'watch'> & {
    state: Pick<Board['state'], 'worktreesKnown' | 'worktreesLooked'>
  }
  boardConfig: BoardConfig
  files: EnvironmentFiles
  log: Pick<Logger, 'error'>
}

interface BoardFeedParts extends BoardReadParts {
  board: Pick<Board, 'read' | 'reviewSince' | 'watch' | 'state'>
  /** Wo die lokalen Vorlagen liegen. */
  appFiles: { file(...parts: string[]): AbsolutePath }
  /** Die Fenster einer Umgebung: Solange eines liest, ruht der Leser ohne Fenster. */
  registry: Pick<WindowRegistry, 'environmentPages'>
  pathPlatform: PathPlatform
}

/** Wie einer das Board liest. `connections`: die Fenster, für die er liest; ohne liest er für keins. */
interface BoardReader {
  files: EnvironmentFiles
  /** Zum Auflisten: ohne die Verweise in den Datenordner. */
  listed: EnvironmentFiles
  connections?: (() => readonly Connection[]) | undefined
  feature?: string | undefined
  /** Bekommt jeden neuen Stand, wenn er für keins liest. */
  seen?: (snapshot: WorkflowSnapshot) => void
  /** Wie der Basisordner in der Antwort heißt. */
  rootSeen?: (root: string) => Promise<string>
}

/**
 * Nur dieses Feature, seine Tickets und was darin fehlt. Die Folge der Tickets fehlt: Sie gilt über alle Features, und wer
 * nur einen Teil davon zurückschriebe, verlöre den Rest.
 */
function onlyFeature(snapshot: WorkflowSnapshot, id: string): WorkflowSnapshot {
  const features = snapshot.features.filter((one) => one.id === id)
  const tickets = snapshot.tickets.filter(({ feature }) => feature === id)
  const paths = new Set<string>(tickets.map(({ path }) => path))
  const { ticketOrder: _, ...rest } = snapshot
  const { truncated, reviewSince, doneInMain } = snapshot
  return {
    ...rest,
    features,
    tickets,
    unreadable: snapshot.unreadable.filter((file) => features.some(({ path }) => file.startsWith(`${path}/`))),
    ...(truncated && { truncated: { ...truncated, ticketsOf: truncated.ticketsOf.filter((one) => one === id) } }),
    ...(reviewSince && {
      reviewSince: Object.fromEntries(Object.entries(reviewSince).filter(([path]) => paths.has(path)))
    }),
    ...(doneInMain && { doneInMain: doneInMain.filter((path) => paths.has(path)) })
  }
}

/**
 * Hält zurück, was gelesen wurde, bevor die Worktrees bekannt waren: Wer vergleicht (`ticket.*`, Auslöser, Prüfläufe), nähme
 * sonst die Fassung im Hauptordner als Stand und die im Worktree als Änderung, bei jedem Öffnen (workflow-board/77).
 * Scheitert der erste Blick, wartet es weiter: Sobald ein späterer gelingt, meldet der Wächter des Boards es, und das
 * nächste Lesen gilt. `ended`: Der erste Blick ist vorbei, es lohnt, neu zu lesen; `known`: ob er gelang.
 */
function onceLooked(
  { worktreesKnown, worktreesLooked }: Pick<Board['state'], 'worktreesKnown' | 'worktreesLooked'>,
  environment: AbsolutePath,
  tell: (snapshot: WorkflowSnapshot) => void
) {
  let settled = !worktreesLooked
  const looked = () => (settled ||= worktreesKnown?.(environment) === true)
  const early = new WeakSet<WorkflowSnapshot>()
  let held: WorkflowSnapshot | undefined
  return {
    looked,
    /** `known`: Waren die Worktrees schon bekannt, als dieses Lesen begann? */
    read(snapshot: WorkflowSnapshot, known: boolean): void {
      if (!known) early.add(snapshot)
      // Ein gleicher Stand bleibt im Strom still; hier ist er der erste, der gilt.
      else if (held && sameWorkflow(held, snapshot)) {
        held = undefined
        tell(snapshot)
      }
    },
    seen(snapshot: WorkflowSnapshot): void {
      held = early.has(snapshot) ? snapshot : undefined
      if (!held) tell(snapshot)
    },
    wait(ended: (known: boolean) => void): void {
      if (looked()) return
      void worktreesLooked?.(environment)
        .catch(() => undefined)
        .then(() => ended(looked()))
    }
  }
}

/** Abnahme und Rücknahme können zwischen zwei Lesungen liegen (workflow-board/99).
 * Nur der nächste sichtbare Stand darf die Rücknahme bestätigen, auch wenn der Inhalt wieder gleich ist. */
function withRestored(previous: WorkflowSnapshot, next: WorkflowSnapshot, restored: Set<string>): BoardChange {
  const change = boardChange(previous, next)
  if (restored.size) {
    for (const ticket of change.tickets.changed) restored.delete(ticket.path)
    for (const ticket of next.tickets) {
      if (restored.delete(ticket.path)) change.tickets.changed.push(ticket)
    }
    restored.clear()
  }
  return change
}

function boardFeed(
  { board, boardConfig, log }: BoardReadParts,
  environment: AbsolutePath,
  { files, listed, connections, feature, seen, rootSeen = async (root) => root }: BoardReader
): OwnedFeed<WorkflowSnapshot, BoardChange> {
  const restored = new Set<string>()
  let published: WorkflowSnapshot | undefined
  const speaker = connections && feature === undefined ? { connections } : undefined
  const { state } = board
  const tell = speaker ? (snapshot: WorkflowSnapshot) => board.watch.told(environment, speaker, snapshot) : seen
  const told = tell && onceLooked(state, environment, tell)
  async function read(): Promise<WorkflowSnapshot> {
    // Ein Fenster zeigt das Board sofort und berichtigt es; alle anderen warten, bis die Worktrees gelesen sind.
    if (!connections) await state.worktreesLooked?.(environment)
    const known = told?.looked() ?? true
    const snapshot = await readNow()
    told?.read(snapshot, known)
    return snapshot
  }
  /** Das erste Lesen gilt vielleicht jemandem, der nur einmal fragt: Es liest alles frisch. */
  let follows = false
  async function readNow(): Promise<WorkflowSnapshot> {
    const { root } = await workflowConfigOf({ boardConfig, files }, environment)
    try {
      const snapshot = await board.read(environment, root, listed, { follows })
      follows = true
      const reviewSince = await board.reviewSince?.(environment, snapshot, connections !== undefined).catch((error) => {
        log.error('Wartezeiten der Prüfliste lesen', error)
        return undefined
      })
      const whole = reviewSince ? { ...snapshot, reviewSince } : snapshot
      const shown = { ...whole, root: await rootSeen(whole.root) }
      return feature === undefined ? shown : onlyFeature(shown, feature)
    } catch (error) {
      log.error(`Workflow lesen in ${environment}`, error)
      return { root: await rootSeen(root), problem: 'unreadable', features: [], tickets: [], unreadable: [] }
    }
  }
  return createFeed<WorkflowSnapshot, BoardChange>({
    read,
    same: sameWorkflow,
    change: (previous, next) => withRestored(previous, next, restored),
    watch(on) {
      const listening = [
        board.watch.onBoard(environment, (touch) => {
          if (typeof touch === 'object') {
            // Der erste Stand enthält ohnehin jedes sichtbare Ticket.
            if (published?.tickets.some((ticket) => ticket.path === touch.restored)) restored.add(touch.restored)
            if (!published || restored.size) on.forget()
          } else if (touch === 'root') on.forget()
          // Bis `ready` fehlen Einzelmeldungen: Danach gleich nachlesen, auch wenn gerade eine frühere Lesung läuft.
          if (touch === 'touched') on.touch()
          else on.refresh()
        }),
        ...(speaker ? [board.watch.speaks(environment, speaker)] : [])
      ]
      let closed = false
      told?.wait((known) => {
        if (closed) return
        if (!known)
          log.error(`Worktrees von ${environment} unbekannt: Ereignisse und Auslöser des Boards warten`, undefined)
        on.refresh()
      })
      return {
        dispose() {
          closed = true
          listening.forEach((one) => one.dispose())
        }
      }
    },
    seen(snapshot) {
      published = snapshot
      told?.seen(snapshot)
    },
    collectMs: COLLECT_MS,
    holdMs: HOLD_MS,
    failed: (error) => log.error('Workflow melden', error)
  })
}

/**
 * Folgt dem Board einer Umgebung ohne Fenster, bis `dispose` (`minimap serve`, `minimap autopilot`): Jeder neue Stand geht
 * an `board.watch.onSnapshot`, wie sonst der eines Fensters.
 */
export function followBoard(parts: BoardReadParts, environment: AbsolutePath): Disposable {
  const { files, board } = parts
  const seen = (snapshot: WorkflowSnapshot) => board.watch.observed(environment, snapshot)
  const feed = boardFeed(parts, environment, { files, listed: files, seen })
  const listening = feed.subscribe(() => {})
  // Der erste Stand kommt nur, wenn ihn jemand holt; scheitert er, steht es schon im Protokoll.
  void feed.snapshot().catch(() => undefined)
  return listening
}

const sameJson = (one: unknown, other: unknown): boolean => JSON.stringify(one) === JSON.stringify(other)

const pagesOf = (
  { registry, pathPlatform }: Pick<BoardFeedParts, 'registry' | 'pathPlatform'>,
  environment: AbsolutePath
) =>
  registry
    .environmentPages()
    .filter((shown) => samePath(shown.environment.path, environment, pathPlatform))
    .map(({ page }) => page)

/**
 * Folgt dem Board einer offenen Umgebung, solange es kein Fenster liest (workflow-board/77): für Ereignisse, Prüfläufe und
 * alle anderen, die über `board.watch.onSnapshot` folgen.
 */
export const followUnattended = (parts: BoardFeedParts, environment: AbsolutePath): Disposable =>
  parts.board.watch.unattended(environment, () => followBoard(parts, environment))

/** Ergibt den Dienst je Umgebung. */
export const createBoardFeeds =
  (parts: BoardFeedParts) =>
  (environment: AbsolutePath): SharedService<BoardFeed> => {
    const { board, boardConfig, log } = parts
    const worktrees = board.state.followWorktrees?.(environment)
    const feeds = createFeedSet()
    const connections = () => pagesOf(parts, environment)

    /** Ein Stand, dessen Änderung der ganze neue Stand ist. */
    function whole<Value>(read: () => Promise<Value>, watch: (on: FeedTouch) => Disposable): Feed<Value> {
      return feeds.own(
        createFeed({
          ...{ read, watch, same: sameJson, change: (_previous, next) => next, collectMs: COLLECT_MS },
          failed: (error) => log.error('Konfiguration oder Vorlagen des Boards lesen', error)
        })
      )
    }

    function seenBy(viewer: ServiceViewer): BoardFeed {
      const files = agentView(parts.files, viewer)
      const listed = withoutClosedLinks(files, viewer)
      const seen = (folder: string) => folderSeenBy(parts.files, viewer, environment, folder)
      return {
        board: (feature) =>
          feeds.own(
            boardFeed(parts, environment, {
              ...{ files, listed, feature, rootSeen: seen },
              ...(isOwner(viewer) && { connections })
            })
          ),
        // Die Wächter sammeln schon selbst: Hier wird gleich gelesen.
        config: () =>
          whole(
            async () => {
              const state = await revisedConfig({ boardConfig, files }, environment)
              const { root, worktreeLocation } = state.config
              const shown = { root: await seen(root), worktreeLocation: await seen(worktreeLocation) }
              return { ...state, config: { ...state.config, ...shown } }
            },
            (on) => board.watch.onConfig(environment, on.refresh)
          ),
        templates: () =>
          whole(
            () => readTemplateLists(files, environment, localTemplates(parts)),
            (on) => board.watch.onTemplates(environment, on.refresh)
          )
      }
    }
    return {
      for: seenBy,
      dispose() {
        feeds.dispose()
        worktrees?.dispose()
      }
    }
  }
