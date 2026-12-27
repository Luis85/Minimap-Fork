/**
 * Das Tor für gekoppelte Geräte (agenten-zugriff/49). Ein Token gilt im Profil.
 * Das Ziel kommt je Aufruf aus dem Bestand des Kerns, nie aus einem mitgeschickten Pfad.
 */
import type { DeviceCaller } from '../../shared/agent-api/caller'
import type { AgentApiReason } from '../../shared/agent-api/define-operation'
import type { AbsolutePath } from '../../shared/brands'
import type { DeviceOrder, DeviceStarts, DeviceWriter } from '../ports/device-orders'
import type { Disposable } from '../ports/disposable'
import type { PairedDevices, PairedDevice } from '../ports/remote-control'

export interface DeviceTargets {
  writer?: (id: string, current: () => boolean, order: DeviceOrder) => DeviceWriter | undefined
  starts?: DeviceStarts
  pulls?: Pick<import('../ports/device-pulls').DevicePulls, 'list' | 'inspect'>
  sessions?: Pick<import('../ports/remote-control').RemoteChat, 'list' | 'read' | 'earlier' | 'watch'>
  isTerminal?: (id: string) => boolean
  projects?: () =>
    | import('../../shared/remote').RemoteProject[]
    | Promise<import('../../shared/remote').RemoteProject[]>
  allowed?: (type: 'session' | 'project', id: string) => Promise<boolean>
  terminal?: import('../ports/device-terminal').DeviceTerminal
  session(id: string): AbsolutePath | undefined
  project(id: string): AbsolutePath | undefined
  hasWindow(root: AbsolutePath): boolean
}

export type Admission =
  | {
      caller: DeviceCaller
      paired(): boolean
      allowed(): Promise<boolean>
      paired(): boolean
      reserve(): boolean
      recheck(): AgentApiReason | undefined
      watch(changed: () => void): Disposable
    }
  | { reason: AgentApiReason }

type Rule = {
  target: 'profile' | 'session' | 'project'
  window: boolean
  right: 'paired' | 'control' | 'start' | 'either' | 'input' | 'native'
  prompt?: boolean
}

const rules = Object.freeze<Record<string, Rule>>({
  'sessions.list': { target: 'profile', window: false, right: 'paired' },
  'sessions.watch': { target: 'profile', window: false, right: 'paired' },
  'remote.projects': { target: 'profile', window: false, right: 'paired' },
  'sessions.get': { target: 'session', window: false, right: 'paired' },
  'sessions.read': { target: 'session', window: false, right: 'paired' },
  'sessions.timeline': { target: 'session', window: false, right: 'paired' },
  'sessions.send': { target: 'session', window: true, right: 'paired', prompt: true },
  'sessions.steer': { target: 'session', window: true, right: 'paired', prompt: true },
  'pull-requests.list': { target: 'project', window: true, right: 'paired' },
  'pull-requests.inspect': { target: 'project', window: true, right: 'paired' },
  'remote.screen': { target: 'session', window: true, right: 'paired' },
  'remote.input': { target: 'session', window: true, right: 'input' },
  'sessions.answer': { target: 'session', window: true, right: 'control' },
  'sessions.interrupt': { target: 'session', window: true, right: 'either' },
  'sessions.start': { target: 'project', window: true, right: 'native' },
  'providers.connection': { target: 'project', window: true, right: 'start' },
  'providers.capabilities': { target: 'project', window: true, right: 'start' }
})

/** Der Regeltest vergleicht die vollständige Liste mit E200. */
export const deviceOperations = Object.keys(rules)

function field(input: unknown, key: string): unknown {
  if (!input || typeof input !== 'object' || !Object.hasOwn(input, key)) return undefined
  return (input as Record<string, unknown>)[key]
}

// Gleitende Minute: Auch über eine Minutengrenze hinweg gilt dieselbe Obergrenze.
function budget(limit: number) {
  const calls = new Map<string, number[]>()
  return (id: string, now: number): boolean => {
    for (const [device, times] of calls) {
      while (times.length && times[0]! <= now - 60_000) times.shift()
      if (!times.length) calls.delete(device)
    }
    const times = calls.get(id) ?? []
    if (times.length >= limit) return false
    times.push(now)
    calls.set(id, times)
    return true
  }
}

/** Bei einer Ansicht bleiben die schon gezeigten Felder geschützt. Schreiben benötigt nur das jeweilige Recht. */
function permissionFor(
  right: Rule['right'],
  sendsPrompt: boolean,
  initial: PairedDevice
): (current: PairedDevice) => boolean {
  if (sendsPrompt) return () => true
  switch (right) {
    case 'either':
      return (current) => current.control || current.start
    case 'control':
    case 'input':
      return (current) => current.control
    case 'native':
    case 'start':
      return (current) => current.start
    case 'paired':
      return (current) => (!initial.control || current.control) && (!initial.start || current.start)
  }
}

function location(target: Rule['target'], targets: DeviceTargets, input: unknown) {
  let allowed = async () => true
  let resolve: (() => AbsolutePath | undefined) | undefined
  if (target !== 'profile') {
    const key = field(input, target)
    if (typeof key !== 'string' || !key) return undefined
    resolve = () => targets[target](key)
    if (targets.allowed) allowed = () => targets.allowed!(target, key)
  }

  return { resolve, allowed }
}

interface Clock {
  on(listener: () => void): Disposable
  emit(): void
}

function periodic(check: () => void): Disposable {
  let timer: ReturnType<typeof setTimeout> | undefined
  function schedule() {
    timer = setTimeout(() => {
      check()
      if (timer !== undefined) schedule()
    }, 1000)
    timer.unref()
  }
  schedule()
  return {
    dispose() {
      clearTimeout(timer)
      timer = undefined
    }
  }
}

function heartbeat(tick: Clock) {
  let watching = 0
  let timer: Disposable | undefined
  return (changed: () => void) => {
    const clock = tick.on(changed)
    watching++
    timer ??= periodic(() => tick.emit())
    return {
      dispose() {
        clock.dispose()
        if (!--watching) {
          timer?.dispose()
          timer = undefined
        }
      }
    }
  }
}

/** Einmal je Profil anlegen, damit ein Verbindungswechsel keine neuen Aufträge freigibt. */
export function createAdmission(
  devices: Pick<PairedDevices, 'recognize' | 'onChange'> & { clock?: Clock },
  now: () => number
) {
  const prompt = budget(30)
  const start = budget(6)
  // Der Bestand meldet Entzüge sofort, aber weder das Erreichen der Ablaufzeit noch den Verlust des
  // letzten Fensters. Ein gemeinsames Lebenszeichen je Profil weckt dafür auch ruhende Ströme.
  const listen = devices.clock ? heartbeat(devices.clock) : periodic
  function watch(changed: () => void): Disposable {
    const stop = devices.onChange(changed)
    const clock = listen(changed)
    let active = true
    return {
      dispose() {
        if (!active) return
        active = false
        clock.dispose()
        stop()
      }
    }
  }
  return (token: string, targets: DeviceTargets, operation: string, input: unknown): Admission => {
    const device = devices.recognize(token)
    if (!device) return { reason: 'no-caller' }
    const { id, control, start: canStart } = device
    const rule = Object.hasOwn(rules, operation) ? rules[operation] : undefined
    if (!rule) return { reason: 'no-access' }
    const { right, target } = rule
    const sendsPrompt = rule.prompt || (right === 'input' && field(input, 'kind') === 'prompt')
    if (right === 'native' && field(input, 'kind') !== 'native') return { reason: 'no-access' }
    const permits = permissionFor(right, !!sendsPrompt, device)
    if (!permits(device)) return { reason: 'no-access' }

    const place = location(target, targets, input)
    if (!place) return { reason: 'invalid-input' }
    const { resolve, allowed } = place
    const environment = resolve?.()
    if (resolve && !environment) return { reason: 'outside-scope' }
    if (rule.window && environment && !targets.hasWindow(environment)) return { reason: 'no-window' }
    return {
      allowed,
      paired: () => devices.recognize(token)?.id === id,
      reserve: () => (!sendsPrompt || prompt(id, now())) && (right !== 'native' || start(id, now())),
      caller: { kind: 'device', id, control, start: canStart, environment },
      watch,
      recheck() {
        try {
          // Ein Zugewinn erweitert eine laufende Ansicht nicht. Entzug beendet sie sofort.
          const current = devices.recognize(token)
          if (!current || current.id !== id || !permits(current)) return 'access-revoked'
          if (resolve?.() !== environment) return 'outside-scope'
          if (rule.window && environment && !targets.hasWindow(environment)) return 'no-window'
          return undefined
        } catch {
          // Ein fehlgeschlagener Bestandszugriff darf weder den Zeitgeber noch weitere Beobachter abbrechen.
          return 'access-revoked'
        }
      }
    }
  }
}
