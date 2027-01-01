/**
 * Läufe, Auslöser und Stapel einer Umgebung als Stand mit Änderungen (workflow-board/88), für die Ströme `workflows.watch-*`.
 * Gelesen wird nur, solange jemand zuhört: nach jeder neuen Revision seines Teils, beim Stapel nach jedem Takt.
 */
import { basename } from 'node:path'
import type { AbsolutePath } from '../../../shared/brands'
import type { MonitoredRun } from '../../../shared/contract/workflow-runs'
import type { StackView } from '../../../shared/workflows/autopilots/stack-view'
import {
  runsViewChange,
  VIEW_PROBLEMS,
  type RunsView,
  type RunsViewChange,
  type TriggersView
} from '../../../shared/workflows/runs-view'
import { createFeed, createFeedSet } from '../../page/feed'
import type { Disposable } from '../../ports/disposable'
import type { Logger } from '../../ports/logger'
import type { WindowRegistry } from '../../ports/window-registry'
import type { RunsChange, WorkflowRuns } from '../../ports/workflow-runs'
import type { createFastlane } from '../../workflows'
import type { viewsSeenBy } from './library-seen'

/** So lange sammelt ein Strom Meldungen, bevor er neu liest, und so lange hält er höchstens zurück. */
const COLLECT_MS = 50
const HOLD_MS = 1_000

type Overview = ReturnType<ReturnType<typeof createFastlane>['overview']>

interface FeedParts extends Pick<WorkflowRuns, 'list' | 'triggers' | 'watch'> {
  environment: AbsolutePath
  registry: Pick<WindowRegistry, 'environmentPages'>
  /** Die Arbeit aller offenen Umgebungen; `onTick`: Sie kann jetzt anders sein. */
  overview(): Overview
  onTick(tell: () => void): Disposable
  /** Ein Lauf, den das Journal schon abgelegt hat (checks/07). */
  archived(run: string): MonitoredRun | undefined
  log: Pick<Logger, 'error'>
}

/** Wie ein Aufrufer den Stand sieht (`viewsSeenBy`). */
type Seen = ReturnType<typeof viewsSeenBy>

const sameJson = (one: unknown, other: unknown): boolean => JSON.stringify(one) === JSON.stringify(other)
const problemOf = (reason: string) => ({ problem: VIEW_PROBLEMS.find((one) => one === reason) ?? 'unavailable' })

/** Der Stapel aus der Sicht eines Ordners; ohne `everywhere` nur, was in ihm liegt. */
function stackSeen({ overview, registry, environment }: FeedParts, everywhere: boolean): StackView {
  const names = new Map(registry.environmentPages().map((item) => [item.environment.path, item.environment.name]))
  const { lane, works, haltedTickets } = overview()
  const isOwn = (one: { environment: AbsolutePath }) => one.environment === environment
  const placed = <T extends { environment: AbsolutePath }>({ environment: place, ...rest }: T) => ({
    ...rest,
    folder: names.get(place) ?? basename(place),
    own: place === environment
  })
  return {
    ...(lane && (everywhere || isOwn(lane)) && { lane: placed(lane) }),
    works: works.filter((one) => everywhere || isOwn(one)).map((one) => placed(one)),
    haltedTickets: haltedTickets.filter(isOwn).map(({ ticket }) => ticket)
  }
}

/** Die drei Ströme einer Umgebung; `dispose` beendet alle, die noch offen sind. */
export function createRunFeeds(parts: FeedParts) {
  const { log } = parts
  const feeds = createFeedSet()
  const timing = {
    collectMs: COLLECT_MS,
    holdMs: HOLD_MS,
    failed: (error: unknown) => log.error('Workflow-Läufe melden', error)
  }
  const onPart = (part: RunsChange['part'], touch: () => void) =>
    parts.watch((change) => {
      if (change.part === part) touch()
    })

  async function readRuns(run: string | undefined): Promise<RunsView> {
    const listed = await parts.list()
    if ('reason' in listed) return { runs: [], background: [], ...problemOf(listed.reason) }
    const { items, background = [] } = listed
    // Kopien: Die Prüfläufe ändern ihren Stand an Ort und Stelle, und verglichen wird mit dem letzten.
    if (run === undefined) return { runs: items, background: background.map((row) => ({ ...row })) }
    const found = items.find((item) => item.run.runId === run) ?? parts.archived(run)
    return { runs: found ? [found] : [], background: [] }
  }
  async function readTriggers(): Promise<TriggersView> {
    const status = await parts.triggers()
    return 'reason' in status ? { actor: null, entries: [], ...problemOf(status.reason) } : status
  }

  const seenRuns = async (seen: Seen, run?: string) => seen.runs(await readRuns(run))
  const seenTriggers = async (seen: Seen) => seen.triggers(await readTriggers())

  return {
    readRuns: seenRuns,
    readTriggers: seenTriggers,
    runs: (seen: Seen, run?: string) =>
      feeds.own(
        createFeed<RunsView, RunsViewChange>({
          ...timing,
          read: () => seenRuns(seen, run),
          same: sameJson,
          change: runsViewChange,
          watch: ({ touch }) => onPart('runs', touch)
        })
      ),
    triggers: (seen: Seen) =>
      feeds.own(
        createFeed<TriggersView, TriggersView>({
          ...timing,
          read: () => seenTriggers(seen),
          same: sameJson,
          change: (_before, after) => after,
          watch: ({ touch }) => onPart('triggers', touch)
        })
      ),
    stack: (everywhere: boolean) =>
      feeds.own(
        createFeed<StackView, StackView>({
          ...timing,
          read: async () => stackSeen(parts, everywhere),
          same: sameJson,
          change: (_before, after) => after,
          watch: ({ touch }) => parts.onTick(touch)
        })
      ),
    dispose: feeds.dispose
  }
}
