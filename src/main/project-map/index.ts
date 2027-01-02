/**
 * Der Dienst hinter dem Port „Projektkarte“ (`ports/project-map.ts`, projektkarte, workflow-board/71), je Umgebung.
 * Beobachtet wird nur, solange jemand der Karte folgt; Meldungen, die kurz nacheinander kommen, ergeben ein Lesen. Was
 * auf Dateien beruht, liest er so, wie der Aufrufer sie sieht.
 */
import type { AbsolutePath } from '../../shared/brands'
import type { EventsApi } from '../../shared/contract/events/subscribe'
import { messages } from '../../shared/i18n/current'
import { projectGraph } from '../../shared/project-graph'
import type { MapData } from '../../shared/project-map'
import type { RegistrationSource, TrackActivity } from '../../shared/registration'
import { asObject } from '../../shared/util/as-object'
import { observeTicketFacts } from '../page/ecs-events'
import { createFeed, createFeedSet, type FeedTouch } from '../page/feed'
import type { LocalEvents } from '../page/local-events'
import type { AutopilotView } from '../../shared/autopilot/runs'
import type { BoardConfig } from '../ports/board-config'
import type { CostProfile } from '../ports/cost-profile'
import type { Disposable } from '../ports/disposable'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { ServiceViewer, SharedService } from '../ports/environment-services'
import type { Git } from '../ports/git'
import type { WatchedLogger } from '../ports/logger'
import type { ProjectMap } from '../ports/project-map'
import { agentView } from '../ports/data-folder'
import { projectPullRequests, recordMemory } from '../pull-requests'
import type { NativeSessions, Sessions } from '../sessions'
import { readFeaturePlans, readProjectIdeas, withoutClosedLinks, workflowConfigOf, type Board } from '../workflow'

/** So lange sammelt die Karte Meldungen, bevor sie neu liest. */
const COLLECT_MS = 50

/** Was erst nach den Fenstern entsteht; gefragt wird es beim Lesen. */
interface LateMapSources {
  list: Pick<Sessions, 'environmentList' | 'onListed'>
  nativeSessions: Pick<NativeSessions, 'overview'>
  git: Git
  autopilot: { stateOf(environment: AbsolutePath): Pick<AutopilotView, 'runs'> }
}

export interface ProjectMapParts {
  files: EnvironmentFiles
  board: {
    read: Board['read']
    state: Pick<Board['state'], 'followWorktrees' | 'worktreesLooked'>
    watch: Pick<Board['watch'], 'onBoard'>
  }
  boardConfig: BoardConfig
  costProfile: Pick<CostProfile, 'readBook'>
  sources(): LateMapSources
  /** Läuft die Erweiterung „Pull Requests“? Ohne sie liest die Karte keine. */
  pullRequestsOn(): boolean
  localEvents?: Pick<LocalEvents, 'every' | 'on'> | undefined
  since: EventsApi['since']
  trackActivity?: TrackActivity | undefined
  /** `during` nennt das Lesen in der Aufzeichnung (remote-control/538). */
  log: Pick<WatchedLogger, 'error' | 'during'>
}

/** Diese Ereignisse ändern die Karte; `ticket.created` kommt gezählt über `observeTicketFacts`. */
const RELEVANT = /^(ticket|files|worktree|session|autopilot|pull-request|extension)\./

/** Ergibt den Dienst je Umgebung. */
export const createProjectMaps =
  (parts: ProjectMapParts) =>
  (root: AbsolutePath): SharedService<ProjectMap> => {
    const { board, boardConfig, log, trackActivity } = parts
    const worktrees = board.state.followWorktrees?.(root)
    const feeds = createFeedSet()

    /** Hört auf alles, was die Karte ändern kann, und bündelt es zu einem Lesen. */
    function watch(on: FeedTouch): Disposable {
      const { list, nativeSessions, git } = parts.sources()
      const listeners: Disposable[] = []
      let live = true
      let timer: ReturnType<typeof setTimeout> | undefined
      let scheduled: ReturnType<TrackActivity> | undefined
      function touched(): void {
        if (timer || !live) return
        scheduled = trackActivity?.(root, 'projectRefresh')
        timer = setTimeout(() => {
          scheduled?.notify()
          scheduled?.dispose()
          scheduled = undefined
          timer = undefined
          on.refresh()
        }, COLLECT_MS)
      }
      const observe = (source: RegistrationSource) => {
        const registration = trackActivity?.(root, source)
        if (registration) listeners.push(registration)
        return (environment: string) => {
          if (environment !== root || !live) return
          registration?.notify()
          touched()
        }
      }
      const boardChanged = observe('boardSnapshot')
      listeners.push(
        list.onListed(observe('sessionList')),
        nativeSessions.overview.onChanged(observe('nativeSessions')),
        board.watch.onBoard(root, () => boardChanged(root)),
        git.worktrees.onViewsChanged(observe('worktreeViews'))
      )
      if (parts.localEvents) {
        const created = observe('ticketCreated')
        const facts = { on: parts.localEvents.on, since: parts.since }
        listeners.push(
          observeTicketFacts(
            facts,
            root,
            () => live,
            () => created(root)
          )
        )
        const changed = observe('projectChanges')
        const stop = parts.localEvents.every(({ name, payload }) => {
          if (name === 'ticket.created' || !RELEVANT.test(name)) return
          const { environment } = asObject(payload)
          if (!environment || environment === root) changed(root)
        })
        listeners.push({ dispose: stop })
      }
      return {
        dispose() {
          live = false
          clearTimeout(timer)
          scheduled?.dispose()
          for (const one of listeners) one.dispose()
        }
      }
    }

    function seenBy(viewer: ServiceViewer): ProjectMap {
      const files = agentView(parts.files, viewer)
      const listed = withoutClosedLinks(files, viewer)
      /** Die Akten, wie dieser Aufrufer sie sieht: nur für ihn, und nur, solange er der Karte folgt. */
      const records = recordMemory(files)
      /** Nur, was an keinem Worktree hängt, der für diesen Aufrufer in Minimaps Datenordner liegt. */
      async function open<T>(rows: readonly T[], folderOf: (row: T) => string): Promise<T[]> {
        const rule = parts.files.dataFolder
        if (!rule) return [...rows]
        const shut = await Promise.all(rows.map((row) => rule.closed(folderOf(row), viewer)))
        return rows.filter((_, index) => !shut[index])
      }
      async function read(days: number, follows: boolean): Promise<MapData> {
        const { list, nativeSessions, git, autopilot } = parts.sources()
        const prs = parts.pullRequestsOn()
        const config = await workflowConfigOf({ boardConfig, files }, root)
        // Keine Einzelabfragen je Session. PR-Liste und Kostenbuch werden nur lokal gelesen.
        const [snapshot, { ideas }, items] = await Promise.all([
          board.read(root, config.root, listed, { follows }),
          readProjectIdeas(files, root, config.root),
          prs ? projectPullRequests(files, root, git, records).catch(() => []) : []
        ])
        const terminal = await list.environmentList(root)
        const native = nativeSessions.overview.list(root)
        const book = parts.costProfile.readBook(root)
        const named = items.flatMap(({ worktree }) => (worktree ? [worktree] : []))
        const known = new Set(await open(named, (folder) => folder))
        return projectGraph({
          ...{ board: snapshot, config, ideas, days, now: Date.now() },
          sessions: [
            ...(terminal.unavailable ? [] : terminal.sessions),
            ...(native.unavailable ? [] : native.sessions)
          ],
          worktrees: await open(git.worktrees.viewsOf(root), ({ path }) => path),
          runs: autopilot.stateOf(root).runs,
          prs: prs
            ? {
                items: items.map((pr) => (pr.worktree && !known.has(pr.worktree) ? { ...pr, worktree: null } : pr)),
                syncedAt: null
              }
            : undefined,
          unassigned: messages().costs.groups.noTicket,
          forkOf: (id) => (book.ok ? book.value.content.sessions[id]?.main?.usage.forkOf : undefined)
        })
      }
      return {
        map(days) {
          // Das erste Lesen gilt vielleicht jemandem, der nur einmal fragt: Es liest das Board frisch.
          let follows = false
          const readNext = async () => {
            const reading = () => read(days, follows)
            const data = await (log.during ? log.during('project-map.read', reading) : reading())
            follows = true
            return data
          }
          const feed = createFeed<MapData, MapData>({
            ...{ read: readNext, watch, collectMs: COLLECT_MS },
            same: (one, other) => JSON.stringify(one) === JSON.stringify(other),
            change: (_previous, next) => next,
            failed: (error) => log.error('Projektkarte lesen', error)
          })
          return feeds.own(feed)
        },
        async plans(id) {
          try {
            // Eine einmalige Antwort berichtigt sich nicht: Ohne den ersten Blick zählte nur der Hauptordner.
            await board.state.worktreesLooked?.(root)
            const config = await workflowConfigOf({ boardConfig, files }, root)
            const snapshot = await board.read(root, config.root, listed)
            const feature = snapshot.features.find((item) => item.id === id)
            return feature ? await readFeaturePlans(files, root, feature.path, snapshot.tickets) : { plans: [] }
          } catch (error) {
            log.error('Pläne eines Features lesen', error)
            return { reason: 'unavailable' }
          }
        }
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
