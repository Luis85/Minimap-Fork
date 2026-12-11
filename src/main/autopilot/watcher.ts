/**
 * Der Wächter des Autopilots (always-on-agents/04, Spec Q8, Q10, Q13, Q14,
 * Q20, Q24, Q27, Q28, Q36): einer je Ordner im Hauptprozess, auch wenn der
 * Ordner in mehreren Fenstern offen ist; er lebt, solange eines davon offen
 * ist. Er beobachtet nicht selbst: Board, Worktrees und Sessions haben ihre
 * Wächter und Abfragen schon, deren Meldungen rufen `attach` und `touch`.
 * Dann liest er (`follow`, eine Lesung zur Zeit), berechnet die Warteschlange
 * (`autopilotQueue`) und startet abholbare Tickets mit dem Start ohne Klick
 * (always-on-agents/03), bis die Gleichzeitigkeit erreicht ist. Was er
 * entscheidet, steht rein in `src/shared/autopilot/watch.ts`.
 *
 * Er startet nichts, bevor er alles kennt: die Worktrees (sonst sähe ein
 * beanspruchtes Ticket aus wie ein neues in „Bereit“), den Status der Sessions
 * (sonst gälte keine als lebend) und ein lesbares Board. Laufende und gerade
 * gelungene Starts merkt er sich je Ordner über das Fenster hinaus (ein Neuladen
 * startet so nichts doppelt); Reihe, Anhalten und gescheiterte Starts stehen in
 * `autopilot.json` und gelten auch nach einem Neustart. Den Verlauf der Läufe
 * (always-on-agents/07) schreibt er bei jedem Start und nach jeder Lesung in
 * `autopilot-runs.json`; die Entscheidungen stehen in `src/shared/autopilot/runs.ts`.
 */
import type { AbsolutePath } from '../../shared/brands'
import { startSettingsOf, type AutopilotConfig } from '../../shared/autopilot/config'
import { autopilotQueue } from '../../shared/autopilot/queue'
import { observedRuns, runsView, startedRun, type AutopilotView } from '../../shared/autopilot/runs'
import {
  keptOutput,
  type AutopilotStartSettings,
  type UnattendedStartResult
} from '../../shared/autopilot/unattended-start'
import {
  afterStart,
  keptFailures,
  resumed,
  runningAutomatic,
  SETTLE_MS,
  stillSettling,
  stillWaiting,
  ticketsToStart,
  unknownState,
  watchState,
  type AutopilotState,
  type RetryOutcome,
  type SettlingStart,
  type WaitingWorktree
} from '../../shared/autopilot/watch'
import type { WorktreeView } from '../../shared/git/worktrees'
import type { Session } from '../../shared/session'
import { follow, type Follower } from '../../shared/util/follow'
import type { WorkflowConfig, WorkflowSnapshot } from '../../shared/workflow/model'
import type { Logger } from '../ports/logger'
import type { Page } from '../ports/page'
import type { AutopilotStore } from './autopilot-store'
import type { RunsStore } from './runs-store'

/** So lange sammelt der Wächter Meldungen, bevor er liest. */
const COLLECT_MS = 150

/** Was der Wächter von außen braucht. Kommt aus dem Zusammenbau (`app/autopilot-parts.ts`). */
export interface AutopilotDependencies {
  /** Der Start ohne Klick (always-on-agents/03). */
  start(environmentPath: AbsolutePath, ticket: string, settings: AutopilotStartSettings): Promise<UnattendedStartResult>
  store: AutopilotStore
  /** Der Verlauf der Läufe (always-on-agents/07). */
  runs: RunsStore
  workflowConfigOf(environmentPath: AbsolutePath): Promise<WorkflowConfig>
  /** Der Stand des Boards mit den geltenden Fassungen aus den Worktrees, wie die Fenster ihn bekommen. */
  boardOf(environmentPath: AbsolutePath, root: string): Promise<WorkflowSnapshot>
  /** Die Worktrees der Umgebung; `undefined`, solange sie kein Fenster gemeldet hat. */
  worktreesOf(environmentPath: AbsolutePath): readonly WorktreeView[] | undefined
  /** Die Sessions der Umgebung; `undefined`, solange ihr Status nicht bekannt ist. */
  sessionsOf(environmentPath: AbsolutePath): Promise<readonly Session[] | undefined>
  /** Schickt einem Fenster den Stand mit den Läufen (`autopilot.changed`). */
  publish(page: Page, state: AutopilotView): void
  /** Ruft `closed`, sobald das Fenster zu ist oder neu lädt; sofort, wenn es das schon ist. */
  whenClosed(page: Page, closed: () => void): void
  now(): number
  log: Pick<Logger, 'error'>
  collectMs?: number
}

/** Was eine Lesung findet; `undefined`, solange der Wächter nicht alles kennt. */
interface Look {
  /** Wann die Lesung begann: Was danach scheiterte, kann sie nicht sehen. */
  seenSince: number
  workflow: WorkflowConfig
  snapshot: WorkflowSnapshot
  worktrees: readonly WorktreeView[]
  sessions: readonly Session[]
}

/** Ein beobachteter Ordner: seine Fenster, seine Lesung und der zuletzt gemeldete Stand. */
interface Folder {
  readonly pages: Map<number, Page>
  readonly follower: Follower
  state: AutopilotView | undefined
  sent: string
}

/** Die Wächter aller Ordner, einmal im Zusammenbau angelegt. */
export function createAutopilot(deps: AutopilotDependencies) {
  const { store, log, now } = deps
  const folders = new Map<string, Folder>()
  /** Laufende Starts je Ordner; nie zwei eines Tickets. Gilt über das Fenster hinaus. */
  const startingByFolder = new Map<AbsolutePath, Set<string>>()
  /** Gelungene Starts je Ordner, bis die Warteschlange sie als beansprucht sieht. */
  const settlingByFolder = new Map<AbsolutePath, SettlingStart[]>()
  /** Fehlstarts mit Worktree je Ordner, bis die Worktrees ihn melden (`WaitingWorktree`). */
  const waitingByFolder = new Map<AbsolutePath, WaitingWorktree[]>()

  function startingOf(environmentPath: AbsolutePath): Set<string> {
    let starting = startingByFolder.get(environmentPath)
    if (!starting) {
      starting = new Set()
      startingByFolder.set(environmentPath, starting)
    }
    return starting
  }

  async function look(environmentPath: AbsolutePath): Promise<Look | undefined> {
    const seenSince = now()
    const sessions = await deps.sessionsOf(environmentPath)
    if (!sessions) return undefined
    const workflow = await deps.workflowConfigOf(environmentPath)
    // Unmittelbar vor dem Board: Es liest die Worktrees, die es in diesem Augenblick kennt.
    const worktrees = deps.worktreesOf(environmentPath)
    if (!worktrees) return undefined
    const snapshot = await deps.boardOf(environmentPath, workflow.root)
    if (snapshot.problem) return undefined
    return { seenSince, workflow, snapshot, worktrees, sessions }
  }

  /** Der Stand mit den Läufen des Ordners, wie die Fenster ihn bekommen. */
  const withRuns = (environmentPath: AbsolutePath, state: AutopilotState): AutopilotView => ({
    ...state,
    runs: runsView(deps.runs.runs(environmentPath))
  })

  function show(environmentPath: AbsolutePath, found: AutopilotState): void {
    const folder = folders.get(environmentPath)
    if (!folder) return
    const state = withRuns(environmentPath, found)
    folder.state = state
    const text = JSON.stringify(state)
    if (text === folder.sent) return
    folder.sent = text
    for (const page of folder.pages.values()) if (!page.isDestroyed()) deps.publish(page, state)
  }

  /** Entscheidet nach einer Lesung: Gedächtnis aufräumen, starten, Stand melden. */
  function decide(environmentPath: AbsolutePath, found: Look | undefined): void {
    const config = store.config(environmentPath)
    let memory = store.memory(environmentPath)
    const starting = startingOf(environmentPath)
    if (!found) return show(environmentPath, unknownState(config, memory, starting))
    const { workflow, snapshot, worktrees, sessions, seenSince } = found
    const queue = autopilotQueue({
      workflow,
      autopilot: config,
      features: snapshot.features,
      tickets: snapshot.tickets,
      worktrees,
      sessions
    })
    const settling = stillSettling(settlingByFolder.get(environmentPath) ?? [], queue, now())
    settlingByFolder.set(environmentPath, settling)
    const waiting = stillWaiting(waitingByFolder.get(environmentPath) ?? [], queue, now())
    waitingByFolder.set(environmentPath, waiting)
    deps.runs.update(environmentPath, (runs) =>
      observedRuns(runs, {
        workflow,
        tickets: snapshot.tickets,
        sessions,
        pending: [...starting, ...settling.map(({ ticket }) => ticket), ...snapshot.unreadable],
        seenSince,
        now: now()
      })
    )
    const failures = keptFailures(memory.failures, queue, { seenSince, unreadable: snapshot.unreadable, waiting })
    if (failures.length !== memory.failures.length) {
      memory = { ...memory, failures }
      store.saveMemory(environmentPath, memory)
    }
    const facts = { queue, config, memory, starting, settling, waiting, running: runningAutomatic(sessions) }
    for (const ticket of ticketsToStart(facts))
      void launch(environmentPath, ticket, { manual: false, settings: startSettingsOf(config) })
    show(environmentPath, watchState(facts))
  }

  /**
   * Startet ein Ticket und merkt sich das Ergebnis. Ein Wurf (darf nicht
   * vorkommen) gilt als *Start gescheitert* mit der Meldung als Ausgabe.
   */
  async function launch(
    environmentPath: AbsolutePath,
    ticket: string,
    { manual, settings }: { manual: boolean; settings: AutopilotStartSettings }
  ): Promise<UnattendedStartResult> {
    const starting = startingOf(environmentPath)
    starting.add(ticket)
    touch(environmentPath)
    let result: UnattendedStartResult
    try {
      result = await deps.start(environmentPath, ticket, settings)
    } catch (error) {
      log.error(`Autopilot startet ${ticket}`, error)
      result = { reason: 'start-failed', output: keptOutput(error instanceof Error ? error.message : String(error)) }
    } finally {
      starting.delete(ticket)
    }
    const at = now()
    store.saveMemory(environmentPath, afterStart(store.memory(environmentPath), ticket, result, { now: at, manual }))
    deps.runs.update(environmentPath, (runs) => startedRun(runs, ticket, result, { now: at, manual }))
    if ('sessionId' in result) {
      const settling = settlingByFolder.get(environmentPath) ?? []
      settlingByFolder.set(environmentPath, [
        ...settling,
        { ticket, sessionId: result.sessionId, until: at + SETTLE_MS }
      ])
    } else if (result.worktree !== undefined || result.reason === 'no-window') {
      // Bis Git den Worktree meldet; ohne Fenster eine Weile kein neuer Versuch (der Wächter endet ohnehin).
      waitingByFolder.set(environmentPath, [
        ...(waitingByFolder.get(environmentPath) ?? []),
        { ticket, until: at + SETTLE_MS }
      ])
    }
    touch(environmentPath)
    return result
  }

  function touch(environmentPath: string): void {
    folders.get(environmentPath)?.follower.touch()
  }

  function close(environmentPath: string, folder: Folder): void {
    folder.follower.close()
    if (folders.get(environmentPath) === folder) folders.delete(environmentPath)
  }

  function createFolder(environmentPath: AbsolutePath): Folder {
    return {
      pages: new Map(),
      state: undefined,
      sent: '',
      follower: follow<Look | undefined>({
        read: () => look(environmentPath),
        same: () => false,
        publish: (found) => decide(environmentPath, found),
        collectMs: deps.collectMs ?? COLLECT_MS,
        failed: (error) => log.error(`Autopilot in ${environmentPath}`, error)
      })
    }
  }

  return {
    /** Ein Fenster zeigt den Ordner (sein Board meldet einen Stand): Der Wächter lebt, solange eines offen ist. */
    attach(environmentPath: AbsolutePath, page: Page): void {
      let folder = folders.get(environmentPath)
      if (!folder) {
        folder = createFolder(environmentPath)
        folders.set(environmentPath, folder)
      }
      const own = folder
      if (!own.pages.has(page.id)) {
        own.pages.set(page.id, page)
        if (own.state) deps.publish(page, own.state)
        deps.whenClosed(page, () => {
          own.pages.delete(page.id)
          if (own.pages.size === 0) close(environmentPath, own)
        })
      }
      own.follower.touch()
    },
    /** Worktrees oder Sessions des Ordners haben sich geändert: neu lesen. */
    touch,
    /** Der Stand für den Dialog; ohne Wächter aus dem Gespeicherten. */
    stateOf: (environmentPath: AbsolutePath): AutopilotView =>
      folders.get(environmentPath)?.state ??
      withRuns(
        environmentPath,
        unknownState(
          store.config(environmentPath),
          store.memory(environmentPath),
          startingByFolder.get(environmentPath) ?? new Set()
        )
      ),
    configOf: (environmentPath: AbsolutePath): AutopilotConfig => store.config(environmentPath),
    /** „Übernehmen“ im Dialog (Q31): speichert, der Wächter liest neu und holt danach. */
    saveConfig(environmentPath: AbsolutePath, config: AutopilotConfig): void {
      store.saveConfig(environmentPath, config)
      touch(environmentPath)
    },
    /** „Fortsetzen“: hebt „angehalten“ auf (Q14). */
    resume(environmentPath: AbsolutePath): void {
      store.saveMemory(environmentPath, resumed(store.memory(environmentPath)))
      touch(environmentPath)
    },
    /**
     * „Erneut starten“ (Q36): startet genau dieses Ticket sofort, auch wenn der
     * Autopilot aus oder angehalten ist oder alle Plätze belegt sind; zählt
     * nicht zu den Fehlstarts. Nach *Vorbereitung gescheitert* bereitet der
     * Start den Worktree noch einmal vor. Läuft schon ein Start des Tickets: `starting`.
     */
    async retry(environmentPath: AbsolutePath, ticket: string): Promise<RetryOutcome> {
      if (startingOf(environmentPath).has(ticket)) return { reason: 'starting' }
      const last = store.memory(environmentPath).failures.find((failed) => failed.ticket === ticket)
      const settings: AutopilotStartSettings = {
        ...startSettingsOf(store.config(environmentPath)),
        ...(last?.reason === 'prepare-failed' && { prepare: true as const })
      }
      const result = await launch(environmentPath, ticket, { manual: true, settings })
      return 'sessionId' in result ? { sessionId: result.sessionId } : { reason: result.reason }
    },
    dispose(): void {
      for (const [environmentPath, folder] of [...folders]) close(environmentPath, folder)
    }
  }
}

export type Autopilot = ReturnType<typeof createAutopilot>
