/**
 * Der gemeinsame Aufbau für die Tests des Registers der Zugriffe (`access-register*.test.ts`): Uhr und Zeitgeber von
 * Hand, Einstellung und Ereignisse zum Nachsehen. Die Werte sind lebendig: Ein Test liest sie direkt und setzt sie über
 * die Funktionen; vor jedem Test beginnen sie neu.
 */
import * as v from 'valibot'
import { beforeEach } from 'vitest'
import { createAccessRegister, type AccessRegister, type PreGrantedAccess } from '@src/main/agent-api'
import { agentIdSchema, clientIdSchema, type AccessHolder, type HeldCaller } from '@src/shared/agent-api/caller'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { recordingEvents, type RecordingEvents } from '@tests/fakes/event-sink'

export const U = absolutePath('/u')
export const V = absolutePath('/v')
export const agentId = v.parse(agentIdSchema, 'minimap')
export const clientId = v.parse(clientIdSchema, 'codex-1')
export const agent: AccessHolder = { kind: 'agent', agentId }
export const client: AccessHolder = { kind: 'client', clientId }
export const ownAgent = (environment = U): HeldCaller => ({ kind: 'minimap-agent', agentId, environment })
export const codex = (environment = U): HeldCaller => ({
  kind: 'external',
  client: clientId,
  connection: 'cli',
  environment
})
export const MINUTE = 60_000

export let now = 1_000
export let timers: { at: number; done: () => void; disposed: boolean }[] = []
export let preGranted: PreGrantedAccess = {}
export let events: RecordingEvents
export let written: [string, string, string | undefined][] = []
/** Was nach dem Schreiben der Einstellung geschieht, wie im Betrieb synchron. */
let onWritten: () => void = () => {}

/** Die Uhr läuft weiter; fällige Zeitgeber feuern. */
export function advance(ms: number): void {
  now += ms
  for (const timer of timers.filter((one) => one.at <= now && !one.disposed)) {
    timer.disposed = true
    timer.done()
  }
}

/** `knows`: wen es noch gibt; ohne Angabe jeden. */
export function register(knows?: (holder: AccessHolder, environment: AbsolutePath) => boolean): AccessRegister {
  return createAccessRegister({
    now: () => now,
    timer: (ms, done) => {
      const timer = { at: now + ms, done, disposed: false }
      timers.push(timer)
      return { dispose: () => (timer.disposed = true) }
    },
    events,
    platform: 'posix',
    knows,
    preGranted: () => preGranted,
    writePreGrant: (environment, holder, level) => {
      written.push([environment, holder.kind === 'client' ? holder.clientId : holder.agentId, level])
      onWritten()
    }
  })
}

export const ask = (access: AccessRegister, caller: HeldCaller, required: 'view' | 'see' | 'control' = 'see') =>
  access.check({ caller, required, environment: U, pageIncluded: true })

beforeEach(() => {
  now = 1_000
  timers = []
  preGranted = {}
  written = []
  onWritten = () => {}
  events = recordingEvents('test', () => now)
})

export const setPreGranted = (access: PreGrantedAccess): void => void (preGranted = access)
export const setOnWritten = (listener: () => void): void => void (onWritten = listener)
/** Die Uhr läuft weiter, aber kein Zeitgeber feuert. */
export const skip = (ms: number): void => void (now += ms)
