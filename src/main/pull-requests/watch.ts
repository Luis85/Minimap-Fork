/**
 * Das regelmäßige Lesen der Pull Requests (workflows/71, ADR 0050): je offener Umgebung, und nur solange dort etwas auf
 * `pull-requests.*` hört. Ein Lesen nach dem anderen; der Takt, „GitHub abgleichen“ und die Synchronisierung von Hand gehen
 * durch denselben Vergleich. Scheitert ein Lesen, bleibt der gespeicherte Stand: Das nächste gelungene meldet alles, was
 * seither geschah. Hört nichts mehr zu, endet der Takt, und der Stand geht: Wer später wieder einschaltet, beginnt neu.
 */
import type { AbsolutePath } from '../../shared/brands'
import type { PrWatchReason, PrWatchState } from '../../shared/pull-request-watch'
import type { Disposable } from '../ports/disposable'
import type { FactsReading, PullRequestFacts } from '../ports/pull-request-facts'
import type { KnownPulls, PullRequestWatchStore, PullsReply } from '../ports/pull-request-watch'
import { comparePulls, readWatchedState, type PullChange, type WatchedState } from './watch-compare'

/** Der Takt wie beim Holen des Autopiloten (ADR 0029), nach Fehlern seltener. */
export const PULLS_INTERVAL = 5 * 60_000
export const PULLS_LONGEST = 30 * 60_000
const TIDY_INTERVAL = 24 * 60 * 60_000

interface PullRequestWatchParts {
  read(root: AbsolutePath, known: KnownPulls | undefined): Promise<PullsReply>
  store: PullRequestWatchStore
  /** Ob in der Umgebung etwas auf Pull Requests hört; `undefined`, wenn es sich gerade nicht sagen lässt. */
  needed(root: AbsolutePath): boolean | undefined
  publish(root: AbsolutePath, change: PullChange): void
  /** Höchstens einmal am Tag nach einem gelungenen Lesen; `wanted` wird falsch, sobald nichts mehr zuhört. */
  tidy?(root: AbsolutePath, wanted: () => boolean): Promise<void>
  /** Der Stand für die Ansicht ist anders als der zuletzt gesagte (workflows/76). */
  changed(root: AbsolutePath, state: PrWatchState): void
  /** Zeitgeber und Uhr, im Test ersetzt. */
  later?(ms: number, run: () => void): () => void
  now?(): number
}

interface Watched {
  root: AbsolutePath
  users: number
  on: boolean
  /** Wechselt, wenn nichts mehr zuhört: Ein Lesen von davor zählt nicht mehr. */
  generation: number
  /** Der gespeicherte Stand gilt nicht, auch wenn er sich nicht löschen ließ. */
  fresh: boolean
  failures: number
  reason?: PrWatchReason | undefined
  /** Das letzte Lesen im Wortlaut, nur im Speicher (workflows/73); ohne Zuhörer keins. */
  latest?: FactsReading | undefined
  /** Der zuletzt gesagte Stand. */
  told: PrWatchState
  cancel?: (() => void) | undefined
  running?: Promise<void> | undefined
  queued?: Promise<void> | undefined
}

function knownOf(state: WatchedState | undefined): KnownPulls | undefined {
  return state && { repository: state.repository, highest: state.highest, open: Object.keys(state.pulls).map(Number) }
}

const unread = (root: AbsolutePath): Watched => ({
  root,
  users: 0,
  on: false,
  generation: 0,
  fresh: false,
  failures: 0,
  told: { on: false, at: null }
})

function afterTimeout(ms: number, run: () => void) {
  const timer = setTimeout(run, ms)
  return () => clearTimeout(timer)
}

export function createPullRequestWatch(parts: PullRequestWatchParts) {
  const { store, later = afterTimeout, now = Date.now } = parts
  const watched = new Map<AbsolutePath, Watched>()

  function stop(entry: Watched) {
    entry.cancel?.()
    entry.cancel = undefined
    entry.generation++
    entry.latest = undefined
    entry.on = false
  }

  function forget(entry: Watched) {
    const stored = store.read(entry.root)
    const empty = 'value' in stored && stored.value === undefined
    entry.fresh = !empty && !store.write(entry.root, undefined)
  }

  /** Ob gelesen werden soll. Ist die Ablage nicht lesbar, bleibt alles, wie es ist, nur gelesen wird nicht. */
  function wanted(entry: Watched): boolean {
    const needed = parts.needed(entry.root)
    if (needed === undefined) return false
    if (!needed) {
      stop(entry)
      forget(entry)
      entry.reason = undefined
      entry.failures = 0
    }
    entry.on = needed
    return needed
  }

  function schedule(entry: Watched) {
    entry.cancel?.()
    const pause = Math.min(PULLS_INTERVAL * 2 ** Math.max(0, entry.failures - 1), PULLS_LONGEST)
    entry.cancel = entry.on ? later(pause, () => void request(entry)) : undefined
  }

  /** Ob das Aufräumen dran ist, und der Zeitpunkt, der danach gespeichert steht. */
  function tidying(previous: WatchedState | undefined) {
    const { tidied = 0 } = previous ?? {}
    const due = !!parts.tidy && now() - tidied >= TIDY_INTERVAL
    return { due, tidied: due ? now() : tidied }
  }

  /** Erst speichern, dann melden: Lieber fehlt nach einem Absturz ein Ereignis, als dass ein Lauf zweimal startet. */
  async function pass(entry: Watched): Promise<PrWatchReason | undefined> {
    const { root, generation } = entry
    const at = now()
    const stored = store.read(root)
    if ('reason' in stored) {
      entry.latest = { at, reason: stored.reason }
      return stored.reason
    }
    const previous = entry.fresh ? undefined : readWatchedState(stored.value)
    const reply = await parts.read(root, knownOf(previous))
    if (entry.generation !== generation) return entry.reason
    entry.latest =
      'reason' in reply ? { at, reason: reply.reason } : { at, pulls: reply.value.pulls, login: reply.value.login }
    if ('reason' in reply) return reply.reason
    const { state, changes } = comparePulls(previous, reply.value, now())
    const { due, tidied } = tidying(previous)
    if (!store.write(root, { ...state, tidied })) return 'unavailable'
    entry.fresh = false
    for (const change of changes) parts.publish(root, change)
    if (due) await parts.tidy?.(root, () => entry.generation === generation)
    return undefined
  }

  async function run(entry: Watched) {
    entry.cancel?.()
    entry.cancel = undefined
    if (wanted(entry)) {
      const { generation } = entry
      const reason = await pass(entry).catch(() => 'unavailable' as const)
      if (entry.generation !== generation) return
      entry.reason = reason
      entry.failures = reason ? entry.failures + 1 : 0
    }
    tell(entry)
    schedule(entry)
  }

  function start(entry: Watched) {
    const running = run(entry).finally(() => {
      if (entry.running === running) entry.running = undefined
    })
    entry.running = running
    return running
  }

  /** Läuft schon eines, folgt genau eines danach: Es sieht auch, was das laufende verpasste. */
  function request(entry: Watched): Promise<void> {
    if (!entry.running) return start(entry)
    entry.queued ??= entry.running.then(() => {
      entry.queued = undefined
      return entry.users > 0 ? start(entry) : undefined
    })
    return entry.queued
  }

  function state(root: AbsolutePath): PrWatchState {
    const entry = watched.get(root)
    if (!entry?.on) return { on: false, at: null }
    const stored = store.read(root)
    const at = 'value' in stored && !entry.fresh ? readWatchedState(stored.value)?.at : undefined
    return { on: true, at: at ?? null, ...(entry.reason ? { reason: entry.reason } : {}) }
  }

  function tell(entry: Watched) {
    const next = state(entry.root)
    const { told } = entry
    if (next.on === told.on && next.at === told.at && next.reason === told.reason) return
    entry.told = next
    parts.changed(entry.root, next)
  }

  function wake(root: AbsolutePath) {
    const entry = watched.get(root)
    if (!entry) return
    const before = entry.on
    const starting = wanted(entry) && !before
    tell(entry)
    if (starting) void request(entry)
  }

  return {
    /** Eine Umgebung ist offen, je Fenster einmal; mit dem letzten Fenster endet ihr Takt, ihr Stand bleibt. */
    open(root: AbsolutePath): Disposable {
      const entry = watched.get(root) ?? unread(root)
      watched.set(root, entry)
      entry.users++
      if (entry.users === 1) wake(root)
      let open = true
      return {
        dispose() {
          if (!open) return
          open = false
          if (--entry.users > 0) return
          stop(entry)
          watched.delete(root)
        }
      }
    },
    /** Eine Aktivierung oder ein wartender Lauf der Umgebung hat sich geändert. */
    wake,
    state,
    /** Der gelesene Stand für die Bedingungen eines Workflowschritts (`PullRequestFacts`, workflows/73). */
    facts: {
      latest: (root: AbsolutePath) => watched.get(root)?.latest,
      async read(root: AbsolutePath) {
        const entry = watched.get(root)
        if (entry) await request(entry)
        return !!entry
      }
    } satisfies PullRequestFacts,
    /** Liest jetzt, auch in der Pause nach einem Fehler; hört nichts zu, liest es nicht. */
    async readNow(root: AbsolutePath): Promise<PrWatchState> {
      const entry = watched.get(root)
      if (entry) await request(entry)
      return state(root)
    }
  }
}
