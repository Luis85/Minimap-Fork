/**
 * Die Aufsicht über den Erweiterungs-Host-Prozess (erweiterungen/12, Q12, Q20, Q23, ADR 0024): Die Haupt-Teile der
 * Nutzer-Erweiterungen laufen in einem gemeinsamen `utilityProcess`, nie im Hauptprozess. Die Aufsicht startet ihn,
 * sobald es Haupt-Teile gibt, die laufen sollen (bereit, nicht abgeschaltet, nicht fehlgeschlagen), und neu, wenn
 * sich diese Menge ändert (`refresh`). Der Host holt genau diese Menge (`parts`).
 *
 * Fehler (Q23): Endet der Host von selbst, startet sie ihn einmal neu. Endet er wieder, schaltet sie die Erweiterung
 * ab, deren Code zuletzt lief (`enter`; ohne Angabe alle dieses Hosts), mit Grund `crashed`, meldet es leise im
 * Fenster (`notify`) und startet die übrigen neu. Ein Bündel, das nicht lädt, ist `load-failed`. Abgeschaltet heißt
 * hier: für diesen Lauf der App aus der Menge genommen; Einstellungen und Daten bleiben. Antwortet der Host auf
 * `ping` nicht in der Frist (Endlosschleife), beendet sie ihn, und es zählt wie ein Absturz. Getrennt wegen
 * `slow-consumer` (`SLOW_CONSUMER_EXIT`) ist kein Absturz: Er startet neu, ohne zu zählen. Das Fenster bleibt in
 * jedem Fall bedienbar: Der Host ist ein eigener Prozess, und jeder Aufruf hat eine Frist.
 *
 * Aufrufe des eigenen Vertrags `ext.<id>.*` (Q20) reicht sie an den Host (`called`) und wartet auf `reply`. Im
 * abgesicherten Start (`safeMode`) startet sie nichts.
 */
import type { CallReason } from '../../../shared/extension-api/own-contract'
import { SLOW_CONSUMER_EXIT } from '../../../shared/extension-api/host-process'
import { extensionHost } from '../../../shared/contract/extension-host'
import type { FailureReason } from '../../../shared/plugins/failure'
import type { Connection } from '../../ports/connection'
import type { Disposable } from '../../ports/disposable'
import type { Logger } from '../../ports/logger'
import type { MainPart } from './user-extensions'

/** Fristen: Lebenszeichen erfragen, darauf warten, auf eine Antwort warten. */
export const HOST_TIMING = { pingMs: 5_000, aliveMs: 10_000, callMs: 30_000 } as const

type Answer = { readonly output: unknown } | { readonly reason: CallReason }

/** Ein laufender Host-Prozess, wie der Adapter ihn gibt (`HostHandle` in `adapters/electron/extension-host-port.ts`). */
interface HostProcess extends Disposable {
  /** Er endete von selbst, mit Exit-Code und dem Ende von stderr. */
  onExit(listener: (code: number, stderr: string) => void): void
}

interface Options {
  /** Startet einen neuen Host-Prozess (`extensionHostIpc(...).start(build)`). */
  start(): HostProcess
  /** Die Haupt-Teile der bereiten Erweiterungen (`UserExtensions.mainParts`). */
  parts(): Promise<readonly MainPart[]>
  /** Die abgeschalteten Erweiterungen (Einstellung `disabledPlugins`). */
  disabled(): readonly string[]
  safeMode: boolean
  /** Meldet dem Fenster leise, dass eine Erweiterung mit Grund abgeschaltet ist. */
  notify(id: string, reason: FailureReason): void
  log: Pick<Logger, 'error' | 'info'>
}

export interface ExtensionHost extends Disposable {
  readonly safeMode: boolean
  /** Gleicht ab, was laufen soll, und startet den Host dafür (neu) oder beendet ihn. */
  refresh(): Promise<void>
  /** Eine Verbindung hat ihr `welcome` bekommen; die des Hosts nimmt die Aufsicht. */
  opened(connection: Connection): void
  /** Die Erweiterungen, die die Aufsicht in diesem Lauf abschaltete, mit Grund. */
  failures(): ReadonlyMap<string, FailureReason>
  /** Was der Host startet. */
  parts(): Promise<readonly MainPart[]>
  enter(key: string): void
  failed(key: string, reason: 'load-failed'): void
  reply(call: number, answer: Answer): void
  alive(): void
  /** Ruft `name` des eigenen Vertrags der Instanz `key`; ohne Instanz oder Host `not-running`. */
  call(key: string | undefined, name: string, input: unknown): Promise<Answer>
}

const notRunning = { reason: 'not-running' } as const
const signature = (parts: readonly MainPart[]) => parts.map(({ key, code }) => `${key}\n${code}`).join('\0')
const idOf = (key: string) => key.split('.')[0] ?? key

export function createExtensionHost(options: Options): ExtensionHost {
  const { log, safeMode } = options
  const failures = new Map<string, FailureReason>()
  const pending = new Map<number, { resolve(answer: Answer): void; timer: ReturnType<typeof setTimeout> }>()
  let current: { handle: Disposable; parts: readonly MainPart[] } | undefined
  let connection: Connection | undefined
  let crashes = 0
  let lastEntered: string | undefined
  let nextCall = 0
  let pinger: ReturnType<typeof setInterval> | undefined
  let silentSince: number | undefined
  let disposed = false

  function settleAll(): void {
    for (const [call, { resolve, timer }] of pending) {
      clearTimeout(timer)
      pending.delete(call)
      resolve(notRunning)
    }
  }

  function stop(): void {
    clearInterval(pinger)
    pinger = undefined
    connection = undefined
    current?.handle.dispose()
    current = undefined
    settleAll()
  }

  async function wanted(): Promise<readonly MainPart[]> {
    if (safeMode || disposed) return []
    const off = new Set(options.disabled())
    return (await options.parts()).filter(({ id }) => !off.has(id) && !failures.has(id))
  }

  function start(parts: readonly MainPart[]): void {
    lastEntered = undefined
    const handle = options.start()
    const started = { handle, parts }
    current = started
    handle.onExit((code, stderr) => {
      if (current !== started) return
      log.error('Erweiterungs-Host beendet', `Code ${code}${stderr ? `, stderr: ${stderr}` : ''}`)
      void lost(code === SLOW_CONSUMER_EXIT)
    })
  }

  /** Der Host endete von selbst oder hing: neu starten, beim zweiten Mal abschalten, wem es galt. */
  async function lost(harmless: boolean): Promise<void> {
    const parts = current?.parts ?? []
    const blamed = lastEntered
    stop()
    if (!harmless && ++crashes >= 2) {
      crashes = 0
      for (const id of new Set(blamed ? [idOf(blamed)] : parts.map(({ id: one }) => one))) {
        failures.set(id, 'crashed')
        options.notify(id, 'crashed')
      }
    }
    await refresh()
  }

  async function refresh(): Promise<void> {
    const parts = await wanted()
    if (current && signature(current.parts) === signature(parts)) return
    stop()
    if (parts.length > 0) start(parts)
  }

  function watch(): void {
    clearInterval(pinger)
    silentSince = undefined
    pinger = setInterval(() => {
      const now = Date.now()
      if (silentSince !== undefined && now - silentSince >= HOST_TIMING.aliveMs) {
        log.error('Erweiterungs-Host antwortet nicht', lastEntered ?? 'unbekannt')
        void lost(false)
        return
      }
      silentSince ??= now
      connection?.send(extensionHost.ping.channel, null)
    }, HOST_TIMING.pingMs)
  }

  return {
    safeMode,
    refresh,
    opened(opened) {
      if (opened.kind !== 'extension-host' || !current) return
      connection = opened
      watch()
    },
    failures: () => failures,
    parts: async () => current?.parts ?? [],
    enter(key) {
      lastEntered = key
    },
    failed(key, reason) {
      const id = idOf(key)
      failures.set(id, reason)
      options.notify(id, reason)
    },
    reply(call, answer) {
      const waiting = pending.get(call)
      if (!waiting) return
      clearTimeout(waiting.timer)
      pending.delete(call)
      waiting.resolve(answer)
    },
    alive() {
      silentSince = undefined
    },
    call(key, name, input) {
      if (!connection || !key || !current?.parts.some((one) => one.key === key)) return Promise.resolve(notRunning)
      const call = nextCall++
      const sent = connection
      return new Promise((resolve) => {
        const timer = setTimeout(() => {
          pending.delete(call)
          resolve({ reason: 'timeout' })
        }, HOST_TIMING.callMs)
        pending.set(call, { resolve, timer })
        sent.send(extensionHost.called.channel, { call, key, name, input })
      })
    },
    dispose() {
      disposed = true
      stop()
    }
  }
}
