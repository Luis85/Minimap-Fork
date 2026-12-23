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
 *
 * Er liest seltener (always-on-agents/12, Q47): nur, solange er an ist, ein
 * Fenster des Ordners den Dialog „Autopilot“ offen hat oder ein Lauf offen ist,
 * dessen Zeitgrenze gilt (`watching`, laufgrenzen/05), und bei den
 * Sessions nur, wenn sich ihr Fingerabdruck ändert (`sessionPrint`: Liste,
 * Status, Ort), nicht bei jedem Zuwachs eines Transkripts. Einschalten,
 * Ausschalten, „Fortsetzen“, das Öffnen des Dialogs und ein Start lesen sofort.
 */
import type { AbsolutePath, ConnectionId } from '../../shared/brands'
import type { AutopilotConfig } from '../../shared/autopilot/config'
import { createPrSelection } from './pr-selection'
import { selectionOffer, type AdoptOutcome } from '../../shared/autopilot/selection-offer'
import { adoptSelection } from './adopt-selection'
import { printOf, watcherRead } from './watcher-read'
import { queueFor, selectedSettings, type Look } from './start-selection'
import type { TicketStartSettings } from './start-ticket'
import { manualRetry } from './retry'
import { timeLimit } from './time-limit'
import { hasOpenRun, holdAtLimit, limitDeadlines } from '../../shared/autopilot/run-limit'
import { thrownFailure } from './start-failures'
import { folderStarts, reserveTicket, type LaunchOutcome } from './folder-starts'
import { ticketHeld } from './ticket-held'
import { observedRuns, runsView, startedRun, type AutopilotView } from '../../shared/autopilot/runs'
import type { UnattendedStartOutcome } from '../../shared/autopilot/unattended-start'
import { adoptedFailures, occupyingSessions, reservedSlots } from '../../shared/autopilot/slots'
import {
  afterStart,
  keptFailures,
  resumed,
  SETTLE_MS,
  stillSettling,
  stillWaiting,
  ticketsToStart,
  unknownState,
  unlistedWorktrees,
  watchState,
  type AutopilotMemory,
  type AutopilotState
} from '../../shared/autopilot/watch'
import { folderKey } from '../../shared/path-containment'
import type { Session } from '../../shared/session'
import { follow, type Follower } from '../../shared/util/follow'
import type { Connection } from '../ports/connection'
import { afterTimeout, syncSchedule, syncReader } from './sync'
import type { AutopilotDependencies } from './watcher-dependencies'
export type { AutopilotDependencies } from './watcher-dependencies'
import { sameTarget, bindIncrement, limitQueue } from './rank-queue'
import { guardStore } from './guard-store'

/** So lange sammelt der Wächter Meldungen, bevor er liest. */
const COLLECT_MS = 150

/**
 * Ein beobachteter Ordner: seine Fenster, seine Lesung, der zuletzt gemeldete
 * Stand und wie der Wecker für die nächste Frist abgesagt wird (`wake`).
 */
interface Folder {
  endLock?: (() => void) | undefined
  readonly environmentPath: AbsolutePath
  readonly pages: Map<ConnectionId, Connection>
  /** Die Fenster mit offenem Dialog „Autopilot“ (Q47): Solange eines da ist, liest der Wächter auch ausgeschaltet. */
  readonly dialogs: Set<ConnectionId>
  /** Der gespeicherte Schalter, hier gehalten: Die Meldungen der Sessions kommen oft, auch ausgeschaltet. */
  on: boolean
  /** Der Fingerabdruck der Sessions der letzten Lesung oder Meldung; `undefined` vor der ersten. */
  print: string | undefined
  readonly reader: ReturnType<typeof syncReader>
  readonly sync: ReturnType<typeof syncSchedule>
  readonly follower: Follower
  state: AutopilotView | undefined
  sent: string
  cancelWake?: (() => void) | undefined
  /** Eine Lesung scheiterte zuletzt: Das Protokoll nennt es einmal, bis eine gelingt. */
  failing: boolean
}

/** Ein Start: über „Erneut starten“ oder von der Automatik, mit seinen Einstellungen. */
type Launch = { manual: boolean; settings: TicketStartSettings }

/** Die Wächter aller Ordner, einmal im Zusammenbau angelegt. */

export function createAutopilot(deps: AutopilotDependencies) {
  const { log, now } = deps
  const later = deps.later ?? afterTimeout
  /** Alle Maps je Ordner unter `folderKey`: Fenster und Sessions schreiben denselben Ordner verschieden. */
  const keyOf = (environmentPath: string): string => folderKey(environmentPath, deps.platform)
  const store = guardStore(deps.store, deps.locks, keyOf)
  const folders = new Map<string, Folder>()
  const startsOf = folderStarts(keyOf)

  /**
   * Stellt den Wecker des Ordners auf die früheste Frist von „gerade gestartet“,
   * „wartet auf den Worktree“ und Zeitgrenze (laufgrenzen/05): Dann liest der
   * Wächter neu, auch wenn sonst nichts meldet. Ein Wecker je Ordner, keine Schleife.
   */
  function wake(environmentPath: AbsolutePath, deadlines: readonly { until: number }[]): void {
    const folder = folders.get(keyOf(environmentPath))
    if (!folder) return
    folder.cancelWake?.()
    folder.cancelWake = undefined
    if (deadlines.length === 0) return
    const until = Math.min(...deadlines.map((one) => one.until))
    folder.cancelWake = later(Math.max(0, until - now()), () => touch(environmentPath))
  }

  const look = watcherRead(deps, remember, (root) => folders.get(keyOf(root)))
  const enforceLimit = timeLimit(deps, store)

  /** Der Stand mit den Läufen des Ordners, wie die Fenster ihn bekommen. */
  const withRuns = (environmentPath: AbsolutePath, state: AutopilotState): AutopilotView => ({
    ...state,
    ...(store.busy(environmentPath) && { runningHeadless: true }),
    runs: runsView(deps.runs.runs(environmentPath))
  })

  function show(environmentPath: AbsolutePath, found: AutopilotState): void {
    const folder = folders.get(keyOf(environmentPath))
    if (!folder) return
    const state = withRuns(environmentPath, { ...found, syncProblem: folder.sync.problem() })
    folder.state = state
    const text = JSON.stringify(state)
    if (text === folder.sent) return
    folder.sent = text
    for (const page of folder.pages.values()) if (!page.isClosed()) deps.publish(page, state)
  }

  async function currentQueue(environmentPath: AbsolutePath, prior: Look, path: string) {
    const fresh = await look(environmentPath)
    const current = store.config(environmentPath)
    if (!fresh || !current.on || store.memory(environmentPath).paused) return undefined
    if (!sameTarget(path, prior.increments, fresh.increments)) return
    const runs = deps.runs.runs(environmentPath)
    return limitQueue(
      holdAtLimit(queueFor(fresh, current, path), runs),
      fresh.increments,
      runs,
      startsOf(environmentPath).starting,
      path
    )
  }

  function pendingTickets(folder: Folder | undefined, candidates: string[], synced: boolean) {
    return folder && deps.sync ? folder.sync.pick(candidates, synced) : candidates
  }

  /** Entscheidet nach einer Lesung: Gedächtnis aufräumen, starten, Stand melden. */
  function decide(environmentPath: AbsolutePath, found: Look | undefined, synced: boolean): void {
    const config = store.config(environmentPath)
    if (store.busy(environmentPath))
      return show(environmentPath, unknownState(config, store.memory(environmentPath), new Set()))
    let memory = store.memory(environmentPath)
    const starts = startsOf(environmentPath)
    const { starting } = starts
    // Ohne Lesung (Board mit Problem, Worktrees nicht gemeldet) liest erst die nächste Meldung von Board oder
    // Worktrees wieder, nicht jede Meldung der Sessions mit gleichem Fingerabdruck (always-on-agents/12).
    if (!found) return show(environmentPath, unknownState(config, memory, starting))
    const folder = folders.get(keyOf(environmentPath))
    // Auch den Schalter: Die Sperre kann der Stopp an der Grenze genommen haben, bevor `store.watch` ihre Freigabe sah.
    if (folder) Object.assign(folder, { failing: false, on: config.on })
    const { workflow, snapshot, sessions, seenSince, deciding } = found
    // Erst die an der Grenze gestoppten Tickets zurückhalten: Sie sollen keinen Platz ihres PRs belegen.
    const before = deps.runs.runs(environmentPath)
    const queue = limitQueue(holdAtLimit(queueFor(found, config), before), found.increments, before, starting)
    const settling = stillSettling(starts.settling, queue, now(), { sessions, gone: [...starts.gone] })
    starts.settling = settling
    const waiting = stillWaiting(starts.waiting, queue, now())
    starts.waiting = waiting
    starts.held = starts.held.filter(({ until }) => now() < until)
    const limits = limitDeadlines(before, config, now(), memory.stopFailures)
    wake(environmentPath, [...settling, ...waiting, ...starts.held, ...(queue.remote ?? []), ...limits])
    deps.runs.update(environmentPath, (runs) =>
      observedRuns(runs, {
        workflow,
        tickets: snapshot.tickets,
        sessions,
        pending: [...starting, ...settling.map(({ ticket }) => ticket), ...snapshot.unreadable],
        stuck: queue.stuck.map(({ ticket }) => ticket.path),
        deciding,
        seenSince,
        now: now()
      })
    )
    memory = adopt(environmentPath, memory, sessions)
    // Vor dem Aufräumen: Ein Fehlstart, dessen Session lebt, belegt weiter, auch wenn er gleich wegfällt.
    const running = occupyingSessions(sessions, { failures: memory.failures, runs: deps.runs.runs(environmentPath) })
    const reserved = reservedSlots(memory.failures, now())
    // Solange der Wächter auf den neuen Worktree wartet, fragt er Git nicht (`waiting`).
    const unlisted = unlistedWorktrees(memory.failures, queue, settling)
    checkGone(
      environmentPath,
      unlisted.filter((ticket) => !waiting.some((one) => one.ticket === ticket))
    )
    const failures = keptFailures(memory.failures, queue, {
      seenSince,
      unreadable: snapshot.unreadable,
      waiting,
      gone: [...starts.gone]
    })
    if (failures.length !== memory.failures.length) {
      const remaining = new Set(failures.map((failed) => failed.ticket))
      starts.gone.forEach((ticket) => {
        if (!remaining.has(ticket)) starts.gone.delete(ticket)
      })
      memory = { ...memory, failures }
      store.saveMemory(environmentPath, memory)
    }
    const facts = { queue, config, memory, starting, settling, waiting, held: starts.held, running, reserved }
    const candidates = ticketsToStart(facts)
    for (const ticket of pendingTickets(folder, candidates, synced)) {
      const settings = selectedSettings(ticket, queue, config, () => currentQueue(environmentPath, found, ticket))
      if (settings)
        void store.writing(environmentPath, () =>
          bindIncrement(found.increments, ticket, settings, (options) => launch(environmentPath, ticket, options))
        )
    }
    // Solange eine alte lokale Auswahl gespeichert ist, das Angebot, sie zu übernehmen (Q109).
    const offer = selectionOffer(config.scope, snapshot.features)
    // Die Starts eben riefen schon `reserveTicket`; `facts` hält noch die Liste davor.
    show(environmentPath, { ...watchState({ ...facts, held: starts.held }), ...(offer && { selectionOffer: offer }) })
  }

  /** Speichert die Konfiguration; der Wächter liest neu und holt danach. */
  function saveConfig(environmentPath: AbsolutePath, config: AutopilotConfig): void {
    if (store.saveConfig(environmentPath, config)) return
    const folder = folders.get(keyOf(environmentPath))
    if (folder) {
      const saved = store.config(environmentPath)
      folder.on = saved.on
      folder.sync.schedule(saved)
    }
    read(environmentPath)
  }

  /**
   * Fehlstarts nach `launched` bekommen die Session, die im Worktree ihres
   * Tickets auftaucht (`adoptedFailures`); sie trägt danach das Zeichen
   * „automatisch“ und belegt ihren Platz, auch wenn der Fehlstart wegfällt (Q43).
   */
  function adopt(
    environmentPath: AbsolutePath,
    memory: AutopilotMemory,
    sessions: readonly Session[]
  ): AutopilotMemory {
    const failures = adoptedFailures(memory.failures, sessions, { now: now(), platform: deps.platform })
    if (failures === memory.failures) return memory
    failures.forEach(({ sessionId }, at) => {
      if (sessionId !== undefined && memory.failures[at]?.sessionId === undefined) deps.markAutomatic(sessionId)
    })
    const next = { ...memory, failures: [...failures] }
    store.saveMemory(environmentPath, next)
    return next
  }

  /**
   * Fragt Git frisch, ob der Worktree eines Fehlstarts aufgeräumt ist, den die
   * Worktrees nicht mehr melden (Q37): Erst dann fällt der Fehlstart weg. Melden
   * sie ihn nur noch nicht, bleibt er (Q13); scheitert Git, auch (Q84). Je Ticket höchstens eine Frage je
   * `SETTLE_MS`; eine Antwort „aufgeräumt“ liest neu.
   */
  function checkGone(environmentPath: AbsolutePath, tickets: readonly string[]): void {
    const { gone, checked } = startsOf(environmentPath)
    for (const ticket of tickets) {
      if (gone.has(ticket) || checked.has(ticket)) {
        const at = checked.get(ticket)
        if (gone.has(ticket) || at === undefined || now() < at + SETTLE_MS) continue
      }
      checked.set(ticket, undefined)
      void deps
        .ticketWorktree(environmentPath, ticket)
        .then((found) => {
          if (found !== undefined) return
          gone.add(ticket)
          read(environmentPath)
        })
        .catch((error: unknown) => log.error(`Autopilot prüft den Worktree von ${ticket}`, error))
        .finally(() => checked.set(ticket, now()))
    }
  }

  /** Startet ein Ticket, das kein Workflow hält; reserviert, bis Verlauf und Gedächtnis den Start kennen. */
  async function launch(environmentPath: AbsolutePath, ticket: string, options: Launch): Promise<LaunchOutcome> {
    const claim = reserveTicket(deps, startsOf(environmentPath), environmentPath, ticket)
    if ('reason' in claim) {
      read(environmentPath)
      return claim
    }
    return launchReserved(environmentPath, ticket, options).finally(() => claim.dispose())
  }

  /**
   * Startet ein Ticket und merkt sich das Ergebnis. Ein Wurf (darf nicht
   * vorkommen) gilt als *Start gescheitert* mit der Meldung als Ausgabe.
   */
  async function launchReserved(environmentPath: AbsolutePath, ticket: string, { manual, settings }: Launch) {
    const starts = startsOf(environmentPath)
    starts.starting.add(ticket)
    read(environmentPath)
    starts.gone.delete(ticket)
    starts.checked.delete(ticket)
    let result: UnattendedStartOutcome
    try {
      result = await deps.start(environmentPath, ticket, settings)
    } catch (thrown) {
      const { error, failure } = thrownFailure(thrown)
      log.error(`Autopilot startet ${ticket}`, error)
      result = failure
    } finally {
      starts.starting.delete(ticket)
    }
    const at = now()
    store.saveMemory(environmentPath, afterStart(store.memory(environmentPath), ticket, result, { now: at, manual }))
    deps.runs.update(environmentPath, (runs) =>
      startedRun(runs, ticket, result, { now: at, manual, pullRequest: settings.pullRequest })
    )
    if (!('reason' in result)) {
      starts.settling = [...starts.settling, { ticket, sessionId: result.sessionId, until: at + SETTLE_MS }]
    } else if (result.worktree !== undefined || result.reason === 'no-window') {
      // Bis Git den Worktree meldet; ohne Fenster eine Weile kein neuer Versuch (der Wächter endet ohnehin).
      starts.waiting = [...starts.waiting, { ticket, until: at + SETTLE_MS }]
    }
    read(environmentPath)
    return result
  }

  /** Liest der Wächter gerade? An, ein Fenster hat den Dialog offen (Q47), oder ein Lauf ist offen: Seine Grenze gilt auch ausgeschaltet. */
  const watching = (folder: Folder): boolean =>
    folder.on || folder.dialogs.size > 0 || hasOpenRun(folder.state?.runs ?? [])

  /** Etwas hat sich geändert: neu lesen, wenn der Wächter gerade liest (`watching`). */
  function touch(environmentPath: string): void {
    const folder = folders.get(keyOf(environmentPath))
    if (folder && watching(folder)) folder.follower.touch()
  }

  /** Neu lesen, auch ausgeschaltet: nach Einschalten, Ausschalten, „Fortsetzen“, Dialog und Start. */
  function read(environmentPath: string): void {
    folders.get(keyOf(environmentPath))?.follower.touch()
  }

  function remember(environmentPath: string, print: string | undefined): void {
    const folder = folders.get(keyOf(environmentPath))
    if (folder) folder.print = print
  }

  /**
   * Die Sessions wurden neu gelesen (`sessions.onListed`, etwa alle 250 ms,
   * solange Agents arbeiten): neu lesen nur bei geändertem Fingerabdruck (Q47). Zu ihm gehören die Sessions mit
   * offener Entscheidungsanmeldung: Endet eine ohne Fortsetzen, bleibt die Liste gleich, der Lauf aber nicht (I9).
   */
  async function sessionsListed(environmentPath: string): Promise<void> {
    const folder = folders.get(keyOf(environmentPath))
    if (!folder || !watching(folder)) return
    let print: string
    try {
      const sessions = await deps.sessionsOf(folder.environmentPath)
      print = printOf(sessions, (await deps.decidingSessions?.(folder.environmentPath)) ?? [])
    } catch {
      // Die Lesung scheitert dann ebenso und meldet es (`failed`); die nächste gelungene Abfrage liest wieder.
      folder.print = undefined
      return folder.follower.touch()
    }
    if (print === folder.print || folders.get(keyOf(environmentPath)) !== folder) return
    folder.print = print
    folder.follower.touch()
  }

  function close(key: string, folder: Folder): void {
    folder.endLock?.()
    folder.cancelWake?.()
    folder.sync.close()
    folder.follower.close()
    if (folders.get(key) === folder) folders.delete(key)
  }

  function createFolder(environmentPath: AbsolutePath): Folder {
    const sync = syncSchedule(later, () => read(environmentPath))
    const config = () => store.config(environmentPath)
    const reader = syncReader(
      deps,
      environmentPath,
      () => folders.get(keyOf(environmentPath))?.sync === sync && config().on
    )
    let synced = false
    const watchedSince = now()
    return {
      sync,
      reader,
      environmentPath,
      pages: new Map(),
      dialogs: new Set(),
      on: store.config(environmentPath).on,
      print: undefined,
      state: undefined,
      sent: '',
      failing: false,
      follower: follow<Look | undefined>({
        read: async () => {
          synced = await sync.beforeRead(() => store.writing(environmentPath, reader.run), config)
          return enforceLimit(environmentPath, await look(environmentPath), watchedSince)
        },
        same: () => false,
        publish: (found) => decide(environmentPath, found, synced),
        collectMs: deps.collectMs ?? COLLECT_MS,
        // Einmal ins Protokoll, bis eine Lesung gelingt; erst eine Meldung von Board, Worktrees oder eine
        // geänderte Session liest wieder, nicht jede Meldung der Sessions (always-on-agents/12).
        failed: (error) => {
          const folder = folders.get(keyOf(environmentPath))
          if (folder?.failing) return
          if (folder) folder.failing = true
          log.error(`Autopilot in ${environmentPath}`, error)
        }
      })
    }
  }

  /** Ein Fenster zeigt den Ordner (sein Board meldet einen Stand): Der Wächter lebt, solange eines offen ist. */
  function attach(environmentPath: AbsolutePath, page: Connection): void {
    const key = keyOf(environmentPath)
    let folder = folders.get(key)
    if (!folder) {
      folder = createFolder(environmentPath)
      folders.set(key, folder)
      const current = folder
      folder.endLock = store.watch(environmentPath, () => {
        const config = store.config(environmentPath)
        current.sync.schedule(config)
        current.on = config.on
        read(environmentPath)
      })
      const config = store.config(environmentPath)
      folder.sync.schedule(config)
      folder.on = config.on
    }
    const own = folder
    if (!own.pages.has(page.id)) {
      own.pages.set(page.id, page)
      if (own.state) deps.publish(page, own.state)
      deps.whenClosed(page, () => {
        own.pages.delete(page.id)
        own.dialogs.delete(page.id)
        if (own.pages.size === 0) close(key, own)
      })
    }
    // Vor der ersten Lesung steht ein offener Lauf nur im gespeicherten Verlauf (laufgrenzen/05).
    if (!own.state && hasOpenRun(deps.runs.runs(environmentPath))) return read(environmentPath)
    touch(environmentPath)
  }

  return {
    selectPr: createPrSelection({ store, look, startsOf, launch, now, runs: deps.runs }),
    attach,
    /** Board oder Worktrees des Ordners haben sich geändert: neu lesen, wenn er gerade liest. */
    touch,
    sessionsListed,
    /** Ein Fenster öffnet oder schließt den Dialog „Autopilot“ (Q47); Öffnen liest sofort. */
    dialog(environmentPath: AbsolutePath, page: Connection, open: boolean): void {
      // Zu: in jedem Ordner, falls das Fenster inzwischen einen anderen zeigt.
      if (!open) return folders.forEach((folder) => folder.dialogs.delete(page.id))
      attach(environmentPath, page)
      folders.get(keyOf(environmentPath))?.dialogs.add(page.id)
      read(environmentPath)
    },
    /** Der Stand für den Dialog; ohne Wächter aus dem Gespeicherten. */
    stateOf: (environmentPath: AbsolutePath): AutopilotView =>
      folders.get(keyOf(environmentPath))?.state ??
      withRuns(
        environmentPath,
        unknownState(store.config(environmentPath), store.memory(environmentPath), startsOf(environmentPath).starting)
      ),
    configOf: (environmentPath: AbsolutePath): AutopilotConfig => store.config(environmentPath),
    /** Dialog und Abschnitt Autopilot (app-rahmen/89): speichert, der Wächter liest neu und holt danach. */
    saveConfig,
    /** „Auswahl ins Repo übernehmen“ (Q109): markiert die Features der lokalen Auswahl, dann fällt sie weg. */
    adoptSelection: (environmentPath: AbsolutePath): Promise<AdoptOutcome> =>
      adoptSelection({
        config: () => store.config(environmentPath),
        features: async () => {
          const board = await deps.boardOf(environmentPath, (await deps.workflowConfigOf(environmentPath)).root)
          return board.problem ? undefined : board.features
        },
        mark: (features) => deps.markFeatures(environmentPath, features),
        save: (config) => saveConfig(environmentPath, config)
      }),
    /** „Fortsetzen“: hebt „angehalten“ auf (Q14). */
    resume(environmentPath: AbsolutePath): void {
      store.saveMemory(environmentPath, resumed(store.memory(environmentPath), now()))
      read(environmentPath)
    },
    /** Hält eine Session das Ticket? Für den Anspruch der Workflow-Auslöser (workflows/28). */
    ticketHeld: (environmentPath: AbsolutePath, ticket: string, withoutClaude: () => Promise<boolean>) =>
      ticketHeld(deps, environmentPath, ticket, withoutClaude),
    retry: manualRetry({ look, startsOf, launch, store, runs: deps.runs, platform: deps.platform }),
    dispose(): void {
      for (const [key, folder] of [...folders]) close(key, folder)
    }
  }
}

export type Autopilot = ReturnType<typeof createAutopilot>
