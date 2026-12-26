/**
 * Der Dienst hinter dem Port „Dem Board folgen“ (`ports/board-feed.ts`, workflow-board/71), je Umgebung. Die Wächter
 * teilen sich alle (`watch.ts`); gelesen wird je Zuhörer, mit den Dateien, wie sein Aufrufer sie sieht. Schließt die
 * Umgebung, enden alle, und mit dem letzten Zuhörer die Wächter.
 */
import { resolve } from 'node:path'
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
import { localTemplates, workflowConfigOf, workflowState } from './follow'
import { sameWorkflow } from './same-workflow'
import { readTemplateLists } from './templates'
import { COLLECT_MS } from './watch'

/** So lange darf ein Stand höchstens zurückgehalten werden, während sich ständig etwas ändert. */
const HOLD_MS = 1_000

interface BoardReadParts {
  board: Pick<Board, 'read' | 'reviewSince' | 'watch'>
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

/** Nur dieses Feature, seine Tickets und was darin fehlt. */
function onlyFeature(snapshot: WorkflowSnapshot, id: string): WorkflowSnapshot {
  const features = snapshot.features.filter((one) => one.id === id)
  const tickets = snapshot.tickets.filter(({ feature }) => feature === id)
  const paths = new Set<string>(tickets.map(({ path }) => path))
  const { truncated, reviewSince, doneInMain } = snapshot
  return {
    ...snapshot,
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

function boardFeed(
  { board, boardConfig, log }: BoardReadParts,
  environment: AbsolutePath,
  { files, listed, connections, feature, seen, rootSeen = async (root) => root }: BoardReader
): OwnedFeed<WorkflowSnapshot, BoardChange> {
  const speaker = connections && feature === undefined ? { connections } : undefined
  async function read(): Promise<WorkflowSnapshot> {
    const { root } = await workflowConfigOf({ boardConfig, files }, environment)
    try {
      const snapshot = await board.read(environment, root, listed)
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
  return createFeed({
    read,
    same: sameWorkflow,
    change: boardChange,
    watch(on) {
      const listening = [
        board.watch.onBoard(environment, (touch) => {
          if (touch === 'root') on.forget()
          // Bis `ready` fehlen Einzelmeldungen: Danach gleich nachlesen, auch wenn gerade eine frühere Lesung läuft.
          if (touch === 'touched') on.touch()
          else on.refresh()
        }),
        ...(speaker ? [board.watch.speaks(environment, speaker)] : [])
      ]
      return { dispose: () => listening.forEach((one) => one.dispose()) }
    },
    ...(seen && { seen }),
    ...(speaker && { seen: (snapshot) => board.watch.told(environment, speaker, snapshot) }),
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

/**
 * Ein eingestellter Ordner (Basisordner, Ort der Worktrees), absolut oder zur Umgebung, wie `viewer` ihn sieht: `''`,
 * wenn der Besitzer ihn in Minimaps Datenordner gelegt hat.
 */
async function folderSeenBy(files: EnvironmentFiles, viewer: ServiceViewer, environment: AbsolutePath, folder: string) {
  if (folder === '') return folder
  return (await files.dataFolder?.closed(resolve(environment, folder), viewer)) ? '' : folder
}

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
  parts.board.watch.unattended(
    environment,
    () => followBoard(parts, environment),
    pagesOf(parts, environment).length > 0
  )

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
              const state = await workflowState({ boardConfig, files }, environment)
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
