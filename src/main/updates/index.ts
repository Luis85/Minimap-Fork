/** Prüft den Release-Feed beim Start und alle sechs Stunden. Installiert erst im Beenden-Ablauf der App. */
import type { UpdateState, UpdateReason } from '../../shared/updates/types'
import { transition } from '../../shared/updates/state'
import type { Logger } from '../ports/logger'
import type { Updater } from '../ports/updater'

const SIX_HOURS = 6 * 60 * 60 * 1000

interface Options {
  updater: Updater | undefined
  recovery(reason: UpdateReason): void
  automatic(): boolean
  prereleases(): boolean
  changed(state: UpdateState): void
  log: Pick<Logger, 'info' | 'warn'>
}

export function updateService({ updater, recovery, automatic, prereleases, changed, log }: Options) {
  let cached = updater?.cached === true
  let state: UpdateState = cached
    ? { status: 'cached' }
    : updater
      ? { status: 'idle', checked: false }
      : { status: 'off' }
  let running: Promise<UpdateState> | undefined
  let timer: ReturnType<typeof setInterval> | undefined
  let manual = false
  let stopped = false
  let ending = false
  let restart = false

  function send(action: Parameters<typeof transition>[1]) {
    if (stopped) return
    state = transition(state, action)
    if (state.status === 'cached') log.warn('updates.unverified', { reason: state.reason })
    else if (state.status === 'failed') log.warn('updates.failed', { reason: state.reason, manual })
    else
      log.info('updates.state', { status: state.status, ...('release' in state && { version: state.release.version }) })
    changed(state)
  }

  let refreshing: Promise<UpdateState> | undefined

  async function delayReason(port: Updater) {
    const active = await port.windowsProcesses()
    if (!active) return 'unknown' as const
    return active.length ? ('busy' as const) : undefined
  }

  /** Vor der Anzeige nur die Prozesse prüfen. Der Download bleibt unverändert. */
  function displayState(): Promise<UpdateState> {
    if (!updater || stopped || state.status !== 'ready') return Promise.resolve(state)
    if (refreshing) return refreshing
    const ready = state
    refreshing = delayReason(updater)
      .then((deferred) => {
        if (!stopped && state === ready && ready.deferred !== deferred) {
          send({ type: 'processes', ...(deferred && { deferred }) })
        }
        return state
      })
      .finally(() => {
        refreshing = undefined
      })
    return refreshing
  }

  async function run(port: Updater) {
    const result = await port.check(prereleases())
    if (stopped) return
    if ('reason' in result)
      return send(
        cached ? { type: 'unverified', reason: result.reason } : { type: 'failed', reason: result.reason, manual }
      )
    cached = false
    if (!result.value) return send({ type: 'current' })
    const release = result.value
    send({ type: 'found', release })
    if (discardPrerelease() || release.mode === 'notice') return
    send({ type: 'download' })
    const downloaded = await port.download(release.version)
    if ('reason' in downloaded) send({ type: 'failed', reason: downloaded.reason, manual })
    else {
      const deferred = await delayReason(port)
      send({ type: 'downloaded', ...(deferred && { deferred }) })
    }
  }

  function discardPrerelease() {
    if (prereleases() || !('release' in state) || !state.release.version.includes('-')) return false
    restart = false
    send({ type: 'stableOnly' })
    return true
  }

  function check(byHand = true): Promise<UpdateState> {
    if (!updater || stopped || state.status === 'ready') return displayState()
    if (running) {
      manual ||= byHand
      return running
    }
    manual = byHand
    send({ type: 'check' })
    running = run(updater)
      .then(() => state)
      .finally(() => {
        running = undefined
      })
    return running
  }

  function schedule() {
    clearInterval(timer)
    if (!updater || stopped || !automatic()) return
    void check(false)
    timer = setInterval(() => void check(false), SIX_HOURS)
  }

  function requestRestart(request: (cancelled: () => void) => void) {
    if (stopped || ending) return 'quitting' as const
    if (restart) return 'pending' as const
    if (state.status !== 'ready') return 'unavailable' as const
    restart = true
    request(() => {
      restart = false
    })
    return 'accepted' as const
  }

  async function install(port: Updater) {
    const result = await port.install(restart, () => ending || stopped)
    if ('reason' in result) {
      log.warn('updates.deferred', { reason: result.reason })
      if (restart && !ending && !stopped) recovery(result.reason)
    } else log.info('updates.install', { restart })
  }

  return {
    state: () => state,
    // Die IPC-Antwort wartet nicht auf PowerShell. Änderungen erreichen alle Fenster über changed.
    snapshot() {
      if (state.status === 'ready') void displayState().catch(() => log.warn('updates.processes', {}))
      return state
    },
    displayState,
    check,
    schedule,
    requestRestart,
    restarting: () => restart,
    windowsProcesses: () => updater?.windowsProcesses(),
    channelChanged() {
      if (!prereleases()) discardPrerelease()
      else if (automatic()) {
        if (!running) void check(false)
        else
          void running.then(() => {
            if (prereleases() && automatic() && !stopped && state.status !== 'ready') void check(false)
          })
      }
    },
    sessionEnd(value: boolean) {
      ending = value
    },
    finish() {
      if (!ending && updater && state.status === 'ready' && !discardPrerelease()) return install(updater)
      return undefined
    },
    dispose() {
      stopped = true
      clearInterval(timer)
    }
  }
}
export type Updates = ReturnType<typeof updateService>
