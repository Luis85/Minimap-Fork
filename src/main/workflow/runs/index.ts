/**
 * Die Workflow-Läufe je Umgebung (Port `ports/workflow-runs.ts`, workflow-board/77). Der Dienst einer Umgebung hält ihren
 * Laufmonitor, den Takt und die Revisionen; er entsteht mit ihr und endet mit ihr, gleich ob ein Fenster sie zeigt. Was
 * alle Umgebungen teilen, steht hier darüber: der Strom der Ereignisse, die Fastlane des Rechners (workflows/88) und die
 * vorgemerkten Prüfläufe.
 *
 * Gebaut wird er mit den Routen (`ipc/routes/all.ts`), weil Ausführer, Eingreifer und der Katalog der Ereignisse erst dort
 * vollständig sind; dem Auflöser gibt ihn `connectWorkflowRuns`.
 */
import { isOwner } from '../../../shared/agent-api/caller'
import type { AbsolutePath, EventId } from '../../../shared/brands'
import { workflowRuns } from '../../../shared/contract/workflow-runs'
import { poll } from '../../../shared/util/follow'
import { asObject } from '../../../shared/util/as-object'
import type { WorkflowSnapshot } from '../../../shared/workflow/model'
import type { RepeatInput } from '../../../shared/workflow/repeat-check'
import { publish } from '../../page/publish'
import type { Disposable } from '../../ports/disposable'
import type { SharedService } from '../../ports/environment-services'
import type { RunsChange, WorkflowRuns } from '../../ports/workflow-runs'
import { createFastlane, runningInJournal } from '../../workflows'
import { createBackgroundChecks } from '../background-checks'
import { workflowConfigOf } from '../follow'
import { boardWithoutWindow } from './board-source'
import { createRunFeeds } from './feeds'
import { librarySeenBy } from './library-seen'
import { laneSeat, runMonitor, type RunMonitor, type RunSurroundings } from './monitor'
import { currentReview, reviewedHead } from './review'
import type { RunParts } from './run-parts'

export type { RunActors, RunParts, TriggerFeed } from './run-parts'

/** So oft sehen Zeitpläne, Fristen und Wartendes nach. */
const TICK_MS = 5_000

/** Der laufende Dienst einer Umgebung. */
interface Running extends Disposable {
  readonly monitor: RunMonitor
  /** Holt einmal nach, was vor dem Öffnen geschah; `false`: noch nicht, die Umgebung ist zu oder ihr Fenster lädt. */
  begin(): boolean
  announce(part: RunsChange['part']): void
}

export function createEnvironmentRuns(parts: RunParts) {
  const { registry, board, feed, log = { error: () => undefined } } = parts
  const live = new Map<AbsolutePath, Running>()
  /**
   * Monitore geschlossener Umgebungen, bei denen noch ein Auftrag unterwegs ist: Er arbeitet zu Ende, und öffnet die
   * Umgebung vorher wieder, führt derselbe Monitor sein Ergebnis weiter. Ein neuer hielte ihn für unterbrochen.
   */
  const finishing = new Map<AbsolutePath, RunMonitor>()
  const fastlane = createFastlane(parts.workflows)
  const seats = new Map<AbsolutePath, ReturnType<typeof laneSeat>>()
  const ticked = new Set<() => void>()
  let latest: EventId | undefined
  let closed = false

  const surroundings: RunSurroundings = {
    isOpen: (environment) => !closed && parts.opener.openEnvironments().includes(environment),
    windowOf(environment) {
      const pages = registry
        .environmentPages()
        .flatMap((item) => (item.environment.path === environment && !item.page.isClosed() ? [item.page] : []))
      return pages.find((page) => !page.isLoading()) ?? pages[0]
    },
    latest: () => latest,
    changed: (environment, part) => live.get(environment)?.announce(part)
  }
  const { isOpen, windowOf } = surroundings

  const checks = createBackgroundChecks({
    original: (root, ticket) => board?.state.assignments?.read(root, ticket),
    head: (root, item) => reviewedHead(parts, root, item),
    start: (root, input) => repeat(root, input, true),
    // Die Prüfläufe stehen in derselben Liste wie die Läufe.
    changed: (root) => surroundings.changed(root, 'runs')
  })

  async function repeat(root: AbsolutePath, input: RepeatInput, automatic = false) {
    const monitor = live.get(root)?.monitor
    if (!monitor || !isOpen(root)) return { reason: 'changed' as const }
    return monitor.repeat(input, async () => (await currentReview(parts, root, input)) && isOpen(root), automatic)
  }

  /** Ein Stand des Boards: Was neu in der Prüfspalte steht, bekommt seinen Prüflauf. */
  function boardSeen(root: AbsolutePath, snapshot: WorkflowSnapshot): void {
    if (!board || snapshot.problem || !isOpen(root)) return
    void board.state
      .serially('background-checks:' + root, async () => {
        const config = await workflowConfigOf(parts, root)
        if (config.root !== snapshot.root || !isOpen(root)) return
        void checks.observe(root, snapshot.tickets, config).catch(() => undefined)
      })
      .catch(() => undefined)
  }

  /** Das Board selbst beobachten, solange es kein Fenster tut. */
  function boardWatch(environment: AbsolutePath): { look(): void } & Disposable {
    const { watcher, log } = parts
    const windowed = () => windowOf(environment) !== undefined
    let own: Disposable | undefined
    const stop = () => {
      own?.dispose()
      own = undefined
    }
    return {
      look() {
        if (windowed()) stop()
        else if (board && watcher && log)
          own ??= boardWithoutWindow({ ...parts, board, watcher, log }, environment, windowed, (snapshot) =>
            boardSeen(environment, snapshot)
          )
      },
      dispose: stop
    }
  }

  function seatOf(environment: AbsolutePath) {
    const seat = seats.get(environment) ?? laneSeat(parts, fastlane, surroundings, environment)
    seats.set(environment, seat)
    return seat
  }

  /** Der Monitor eines Dienstes: der, der hier noch einen Auftrag zu Ende führt, sonst ein neuer. */
  function monitorOf(environment: AbsolutePath, seat: ReturnType<typeof laneSeat>): RunMonitor {
    const kept = finishing.get(environment)
    if (!kept) return runMonitor(parts, seat, surroundings, environment)
    finishing.delete(environment)
    seat.attach(kept.controls)
    return kept
  }

  function run(environment: AbsolutePath, listeners: ReadonlySet<(change: RunsChange) => void>): Running {
    const seat = seatOf(environment)
    const monitor = monitorOf(environment, seat)
    const revisions = { runs: 0, triggers: 0 }
    const watching = boardWatch(environment)
    const ticks = parts.trackActivity?.(environment, 'workflowTick')
    let begun = false

    function begin(): boolean {
      if (begun || !isOpen(environment)) return begun
      // An einem ladenden Fenster hielte jeder Auftrag gleich wieder an; seine erste Frage oder der Takt holt nach.
      if (windowOf(environment)?.isLoading()) return false
      begun = true
      void monitor.open().catch(() => undefined)
      return true
    }
    const timer = poll({
      ms: TICK_MS,
      look: async () => (begin() && isOpen(environment) ? environment : undefined),
      same: () => false,
      async apply(_, alive) {
        if (!alive()) return true
        watching.look()
        ticks?.notify()
        await monitor.tick()
        for (const tell of ticked) tell()
        return true
      },
      failed: () => {
        /* Beim nächsten Poll bleibt der letzte dauerhafte Prüfpunkt maßgeblich. */
      }
    })
    return {
      monitor,
      begin,
      announce(part) {
        const change = { part, revision: (revisions[part] += 1) }
        for (const item of registry.environmentPages())
          if (item.environment.path === environment) publish(item.page, workflowRuns.changed, change)
        for (const listener of listeners) listener(change)
      },
      dispose() {
        timer.close()
        ticks?.dispose()
        watching.dispose()
        seat.detach()
        const left = () => void (finishing.get(environment) === monitor && finishing.delete(environment))
        if (monitor.whenIdle(left)) finishing.set(environment, monitor)
      }
    }
  }

  /** Die Arbeit aller offenen Umgebungen für den Stapel (workflows/90); `onTick`: Er kann jetzt anders sein. */
  const stack = {
    overview: () => fastlane.overview(),
    onTick(tell: () => void): Disposable {
      ticked.add(tell)
      return { dispose: () => void ticked.delete(tell) }
    }
  }

  /** Der Dienst einer Umgebung; der Auflöser hält je Umgebung einen. */
  function create(environment: AbsolutePath): SharedService<WorkflowRuns> {
    const listeners = new Set<(change: RunsChange) => void>()
    const running = run(environment, listeners)
    const { monitor } = running
    live.set(environment, running)
    const shared = {
      isOpen: () => isOpen(environment),
      async list(): ReturnType<WorkflowRuns['list']> {
        await monitor.ready
        const result = monitor.list()
        const background = checks.status(environment)
        return 'items' in result && background.length ? { ...result, background } : result
      },
      agents: () => parts.workflowActors?.agents?.(environment) ?? [],
      grant: monitor.grant,
      start: monitor.start,
      control: monitor.control,
      repeat: (input: RepeatInput) => repeat(environment, input),
      testService: monitor.testService,
      revoke: async (file: string) => monitor.revoke(file),
      saveSecret: monitor.saveSecret,
      triggers: async () => monitor.triggers.status(),
      activate: monitor.triggers.activate,
      deactivate: monitor.triggers.deactivate,
      catchUp: monitor.triggers.catchUp,
      watch(changed: (change: RunsChange) => void): Disposable {
        listeners.add(changed)
        return { dispose: () => void listeners.delete(changed) }
      }
    }
    const feeds = createRunFeeds({ ...shared, ...stack, registry, environment, log })
    return {
      for(caller) {
        running.begin()
        return {
          ...shared,
          ...librarySeenBy(parts, caller, environment, { ...monitor, repeat: shared.repeat }),
          followRuns: feeds.runs,
          followTriggers: feeds.triggers,
          followStack: () => feeds.stack(isOwner(caller))
        }
      },
      dispose() {
        if (live.get(environment) === running) live.delete(environment)
        feeds.dispose()
        listeners.clear()
        running.dispose()
      }
    }
  }

  // Ein Ereignis weckt die Auslöser jeder offenen Umgebung; ein Fenster, das eine Umgebung öffnet, holt nach.
  const listening = feed?.every((event) => {
    latest = event.id
    for (const [environment, running] of live) {
      // Wer noch nicht nachgelesen hat, findet das Ereignis dabei im Journal.
      if (!isOpen(environment) || !running.begin()) continue
      const { monitor } = running
      const opened = event.name === 'environment.opened' && asObject(event.payload)['environment'] === environment
      void (opened ? monitor.open() : monitor.wake(event)).catch(() => undefined)
    }
  })
  const relisted = parts.list?.onListed((environment) => {
    const monitor = isOpen(environment) ? live.get(environment)?.monitor : undefined
    void monitor?.listed().catch(() => undefined)
  })
  const boards = board?.watch?.onSnapshot?.((root, _connection, snapshot) => boardSeen(root, snapshot))
  const trees = parts.worktrees?.onViewsChanged?.((root) => {
    const environment = parts.opener.openEnvironments().find((open) => open === root)
    if (environment && !closed) void checks.retry(environment).catch(() => undefined)
  })

  return {
    create,
    /**
     * Ob ein Prüflauf die Abnahme des Tickets sperrt. In einer offenen Umgebung hat ihr Monitor unterbrochene Läufe schon
     * wiederhergestellt, auch nach einem Neustart und ohne Fenster; entscheidend ist danach allein das Laufjournal.
     */
    async reviewBusy(root: AbsolutePath, ticket: string): Promise<boolean> {
      if (checks.busy(root, ticket)) return true
      await live.get(root)?.monitor.ready
      return checks.busy(root, ticket) || runningInJournal(parts.workflows, root, ticket)
    },
    dispose() {
      closed = true
      listening?.()
      relisted?.dispose()
      boards?.dispose()
      trees?.dispose()
      ticked.clear()
    }
  }
}

/** Die Läufe aller Umgebungen eines Zusammenbaus. */
export type EnvironmentRuns = ReturnType<typeof createEnvironmentRuns>
