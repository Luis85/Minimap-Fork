import { join, relative } from 'node:path'
import type { BoardConfig } from '../ports/board-config'
import type { BoardSessions } from '../ports/board-sessions'
import type { GitReview, GitWorkflow, GitWorktrees } from '../ports/git'
import type { NativeSessions } from '../sessions'
import type { AppParts } from './app-parts'
import { createAssignments, createBoard, workflowConfigOf, type Board } from '../workflow'
import type { EventSink } from '../ports/event-sink'
import type { ReviewProfile } from '../ports/review-profile'
import type { WindowRegistry } from '../ports/window-registry'
import type { Logger } from '../ports/logger'
import type { MainThreadWatch } from '../diagnostics'
import { RECIPIENT } from '../ports/data-folder'
import type { EnvironmentFiles } from '../ports/environment-files'
import { createAutomaticReview, reviewMaterial } from '../independent-review'
import type { AbsolutePath } from '../../shared/brands'
import { providerId } from '../../shared/sessions/native-values'
import * as v from 'valibot'
import { entry } from '../../shared/contract/values'

const claude = v.parse(providerId, 'claude')

/** Die installierte CLI-Version, nur mit Freigabe zum Nachsehen (wie „Laufzeit prüfen“ in den Einstellungen). */
export function cliVersionOf(sessions: NativeSessions) {
  return async (root: AbsolutePath) => {
    // Die Version hängt an keinem Konto, darum zählt die Kontoauswahl des Projekts nicht (mehrere-konten/18).
    if (!sessions.canProbe(root, claude, { existing: true })) return undefined
    const report = await sessions.providerFor(claude)?.inspectRuntime?.()
    return report?.version ?? undefined
  }
}

/** So lange gilt ein erfragtes Konto; jede Anzeige des Prüfstands fragt danach. */
const ACCOUNT_CACHE_MS = 30_000

/** Das heutige Konto von Claude für die unabhängige Review, nur mit Freigabe zum Nachsehen (77.3). */
export function accountOf(
  sessions: NativeSessions,
  /** Das Standardkonto des Ordners (mehrere-konten/08): In ihm läuft die Review. */
  reviewer: (root: AbsolutePath) => string | undefined,
  now = Date.now
) {
  const cached = new Map<string, { at: number; account: Promise<string | undefined> }>()
  return (root: AbsolutePath): Promise<string | undefined> => {
    const instance = v.safeParse(providerId, reviewer(root))
    if (!instance.success || !sessions.canProbe(root, instance.output)) return Promise.resolve(undefined)
    const known = cached.get(instance.output)
    if (known && now() - known.at <= ACCOUNT_CACHE_MS) return known.account
    const asked = sessions.providerFor(instance.output)?.connection()
    const account = (asked ?? Promise.resolve(undefined)).then(
      (connection) => (connection?.state === 'ready' ? connection.accountId : undefined),
      () => undefined
    )
    cached.set(instance.output, { at: now(), account })
    return account
  }
}

interface Parts {
  board: Board
  boardConfig: BoardConfig
  reviewProfile: ReviewProfile
  files: EnvironmentFiles
  registry: WindowRegistry
  /** Die eigene Lesung des Worktrees für das Material der Review (Port `Git`, architecture/134). */
  git: { review: Pick<GitReview, 'read'>; worktrees: Pick<GitWorktrees, 'ticketWorktree' | 'onViewsChanged'> }
  nativeSessions: NativeSessions
  /** Das Konto, in dem die Review eines Ordners läuft: sein Standardkonto (mehrere-konten/08). */
  reviewer: (root: AbsolutePath) => string | undefined
  /** Der Sink: Ein neuer Stand eines Reviews ist `ticket.review-changed` (architecture/135). */
  events: Pick<EventSink, 'publish'>
  log: Logger
}

/** Das Board und das Gedächtnis des vereinbarten Auftrags lesen dieselben Dateien. */
export function createReviewBoard(
  { files, watcher }: Pick<AppParts, 'files' | 'watcher'>,
  {
    reviewProfile,
    boardConfig,
    boardSessions,
    log,
    localTemplates,
    during
  }: Pick<Parts, 'reviewProfile' | 'boardConfig' | 'log'> & {
    boardSessions: BoardSessions
    localTemplates?: string
    during?: MainThreadWatch['during']
  },
  /** Der Port `Git` entsteht nach dem Board; es fragt Worktrees und HEAD erst beim Lesen (architecture/134). */
  git: () => {
    worktrees: Pick<GitWorktrees, 'viewsOf' | 'hasViews' | 'follow' | 'looked'>
    workflow: Pick<GitWorkflow, 'head'>
  }
): Board {
  return createBoard({
    reviewProfile,
    boardConfig,
    sessions: boardSessions,
    files,
    watcher,
    log,
    localTemplates,
    ...(during && { during }),
    worktreesOf: (path) => git().worktrees.viewsOf(path),
    worktreesKnown: (path) => git().worktrees.hasViews(path),
    followWorktrees: (path) => git().worktrees.follow(path),
    worktreesLooked: (path) => git().worktrees.looked(path),
    assignments: createAssignments(files, reviewProfile, { head: (repo) => git().workflow.head(repo) })
  })
}

export function wireReviews(parts: Parts) {
  const { board, git, reviewProfile, nativeSessions, registry, events, log, reviewer } = parts
  const { worktrees } = git
  const shownIn = (root: AbsolutePath) =>
    registry.environmentPages().some(({ environment }) => environment.path === root)
  const service = createAutomaticReview({
    async ticket(root, path) {
      if (shownIn(root)) return undefined
      const { tickets } = await board.read(root, (await workflowConfigOf(parts, root)).root)
      return tickets.find((one) => one.path === path)
    },
    reviewProfile,
    review: nativeSessions.review,
    cliVersion: cliVersionOf(nativeSessions),
    account: accountOf(nativeSessions, reviewer),
    provider: reviewer,
    finding: (root, path) => board.state.reviewHistory?.record(root, path, 'finding'),
    async material(root, item) {
      const original = board.state.assignments?.read(root, item.path)
      if (!original) return
      const path = item.worktree ?? (await worktrees.ticketWorktree(root, item.path))
      if (typeof path !== 'string') return
      /** Wie Git die Dateien nennt; ist die Umgebung ein Unterordner des Hauptordners, zählt die Liste auch ab ihr. */
      const namesIn = (folder: string, mainFolder: string | undefined) => {
        const inTree = mainFolder === undefined ? '' : relative(mainFolder, root)
        const projects = inTree === '' || inTree.startsWith('..') ? [folder] : [folder, join(folder, inTree)]
        return parts.files.dataFolder?.credentialNames(RECIPIENT, { folder, projects }) ?? (() => false)
      }
      return reviewMaterial(root, { ...item, worktree: path }, original, {
        reviewRead: git.review.read,
        async closed(file, mainFolder) {
          const { dataFolder } = parts.files
          if (!dataFolder) return false
          return mainFolder === undefined || dataFolder.closedInRepository(mainFolder, file, RECIPIENT)
        },
        credentials: (file, mainFolder) => namesIn(path, mainFolder)(file),
        sourceCredentials: async (file) =>
          (await parts.files.dataFolder?.credentials(join(root, file), RECIPIENT, { projects: [root] })) === true
      })
    },
    notify(root, path) {
      // Leer heißt: jedes Ticket der Umgebung, etwa nach dem Schalter.
      const ticket = v.safeParse(entry, path)
      events.publish('ticket.review-changed', {
        environment: root,
        ...(path && ticket.success && { ticket: ticket.output })
      })
    }
  })
  const boardWatch = board.watch.onSnapshot((root, snapshot) => {
    // Ein Review startet einen Agenten: nur, solange ein Fenster die Umgebung zeigt.
    const shown = () => shownIn(root)
    if (snapshot.problem || !shown()) return
    void board.state
      .serially('review:' + root, async () => {
        const config = await workflowConfigOf(parts, root)
        if (config.root !== snapshot.root || !shown()) return
        // Das Warten auf ein Urteil darf neuere Ticketfassungen nicht zurückhalten.
        void service.observe(root, snapshot.tickets, config).catch((error) => log.error('Review beobachten', error))
      })
      .catch((error) => log.error('Review-Konfiguration lesen', error))
  })
  const trees = worktrees.onViewsChanged((path) => {
    for (const { environment } of registry.environmentPages()) {
      if (environment.path === path) {
        service.recheck(environment.path)
        break
      }
    }
  })
  return {
    ...service,
    dispose() {
      boardWatch.dispose()
      trees.dispose()
      service.dispose()
    }
  }
}
