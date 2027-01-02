/**
 * Das Tor für gekoppelte Geräte (agenten-zugriff/49). Ein Token gilt im Profil.
 * Das Ziel kommt je Aufruf aus dem Bestand des Kerns, nie aus einem mitgeschickten Pfad.
 */
import type { DeviceCaller } from '../../shared/agent-api/caller'
import type { AgentApiReason } from '../../shared/agent-api/define-operation'
import type { AbsolutePath } from '../../shared/brands'
import type { Disposable } from '../ports/disposable'
import type { PairedDevices, PairedDevice } from '../ports/remote-control'

import type { DeviceTargets } from '../ports/device-gate'

export type Admission =
  | {
      caller: DeviceCaller
      paired(): boolean
      /** Die Rechte, die das Gerät jetzt hat; auch ein Entzug nach der Annahme zählt. */
      controls(): boolean
      starts(): boolean
      allowed(): Promise<boolean>
      reserve(): boolean
      recheck(phase?: 'delivery'): AgentApiReason | undefined
      watch(changed: () => void): Disposable
    }
  | { reason: AgentApiReason }

type Rule = {
  target: 'profile' | 'session' | 'project'
  window: boolean
  right: 'both' | 'paired' | 'control' | 'start' | 'either' | 'input' | 'native'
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
  // Was der Mensch am Rechner freigibt, gibt auch frei, wer dort Freigaben erteilen darf (checks/11).
  'remote.grants': { target: 'project', window: true, right: 'control' },
  'remote.decide-grant': { target: 'project', window: true, right: 'control' },
  'remote.checks': { target: 'project', window: true, right: 'paired' },
  'remote.check-content': { target: 'project', window: true, right: 'control' },
  'remote.check-document': { target: 'project', window: true, right: 'paired' },
  'remote.order-check': { target: 'project', window: true, right: 'control' },
  'remote.save-check-group': { target: 'project', window: true, right: 'control' },
  'remote.access-requests': { target: 'project', window: true, right: 'control' },
  'remote.decide-access': { target: 'project', window: true, right: 'control' },
  'remote.arrange-pull': { target: 'project', window: true, right: 'control' },
  'remote.change-pull-check': { target: 'project', window: true, right: 'control' },
  'remote.link-pull-tickets': { target: 'project', window: true, right: 'control' },
  'remote.rank-backlog': { target: 'project', window: true, right: 'control' },
  'remote.report-view': { target: 'profile', window: false, right: 'paired' },
  'remote.mark-read': { target: 'session', window: false, right: 'paired' },
  'remote.answer-question': { target: 'session', window: true, right: 'control' },
  'remote.routines': { target: 'project', window: true, right: 'both' },
  'roadmap.read': { target: 'project', window: true, right: 'paired' },
  'remote.assign-agent': { target: 'session', window: true, right: 'control' },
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
  const calls = new Map<string, { at: number; key: string | undefined }[]>()
  return (id: string, now: number, key?: string): boolean => {
    for (const [device, times] of calls) {
      while (times.length && times[0]!.at <= now - 60_000) times.shift()
      if (!times.length) calls.delete(device)
    }
    const times = calls.get(id) ?? []
    if (key && times.some((call) => call.key === key)) return true
    if (times.length >= limit) return false
    times.push({ at: now, key })
    calls.set(id, times)
    return true
  }
}

/**
 * Bei einer Ansicht bleiben die schon gezeigten Felder geschützt. Schreiben benötigt nur das jeweilige Recht; ein Auftrag
 * an einen Chat nur die Kopplung, was er dort auslösen darf, prüft der Chat selbst (remote-control/368). Im Terminal ist
 * ein Auftrag Text mit Enter und kann eine Rückfrage beantworten: Er braucht das Recht wie jede andere Eingabe.
 */
function permissionFor({ right, prompt }: Rule, initial: PairedDevice): (current: PairedDevice) => boolean {
  if (prompt) return () => true
  switch (right) {
    case 'both':
      return (current) => current.control && current.start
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

/** Das erforderliche Recht gilt bei der Annahme und bei jeder späteren Prüfung. */
function accessFor(operation: string, input: unknown, device: PairedDevice) {
  const rule = Object.hasOwn(rules, operation) ? rules[operation] : undefined
  if (!rule) return
  const { right } = rule
  if (right === 'native' && field(input, 'kind') !== 'native') return
  const sendsPrompt = rule.prompt || (right === 'input' && field(input, 'kind') === 'prompt')
  const permits = permissionFor(rule, device)
  return permits(device) ? { rule, sendsPrompt, permits } : undefined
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

/** Einmal je Profil anlegen, damit ein Verbindungswechsel keine neuen Aufträge freigibt. */
export function createAdmission(devices: Pick<PairedDevices, 'recognize' | 'onChange'>, now: () => number) {
  const prompt = budget(30)
  const start = budget(6)
  // Gleichzeitige Nachfragen teilen die Reservierung schon vor der Übergabe an den Starter.
  // Auch nach einer Minute kennt dieser noch den laufenden Aufruf oder sein Ergebnis.
  function reserveStart(id: string, root: AbsolutePath | undefined, targets: DeviceTargets, input: unknown) {
    const request = field(input, 'request')
    if (!root || typeof request !== 'string') return start(id, now())
    return targets.starts?.known?.(request, root) || start(id, now(), JSON.stringify([root, request]))
  }
  // Der Zusammenbau meldet Entzug, Ablauf und das Schließen eines Fensters; auch ruhende Ströme enden dann. Wechselt eine
  // Session ihr Projekt oder endet die Freigabe, merkt es erst die Prüfung vor dem nächsten Element.
  const watch = (changed: () => void): Disposable => ({ dispose: devices.onChange(changed) })
  return (token: string, targets: DeviceTargets, operation: string, input: unknown): Admission => {
    const device = devices.recognize(token)
    if (!device) return { reason: 'no-caller' }
    const { id, control, start: canStart } = device
    const access = accessFor(operation, input, device)
    if (!access) return { reason: 'no-access' }
    const { rule, sendsPrompt, permits } = access
    const place = location(rule.target, targets, input)
    if (!place) return { reason: 'invalid-input' }
    const { resolve, allowed } = place
    const environment = resolve?.()
    if (resolve && !environment) return { reason: 'outside-scope' }
    if (rule.window && environment && !targets.hasWindow(environment)) return { reason: 'no-window' }
    return {
      allowed,
      paired: () => devices.recognize(token)?.id === id,
      controls: () => !!devices.recognize(token)?.control,
      starts: () => !!devices.recognize(token)?.start,
      reserve: () =>
        (!sendsPrompt || prompt(id, now())) &&
        (rule.right !== 'native' || reserveStart(id, environment, targets, input)),
      caller: { kind: 'device', id, control, start: canStart, environment },
      watch,
      recheck(phase) {
        try {
          // Ein Zugewinn erweitert eine laufende Ansicht nicht. Entzug beendet sie sofort.
          const current = devices.recognize(token)
          if (!current || current.id !== id || !permits(current)) return 'access-revoked'
          // Eine angenommene Vormerkung bleibt an die Session gebunden, auch ohne
          // offenes Fenster. Die Kopplung und ihr Recht gelten bis zur Zustellung.
          if (phase === 'delivery') return
          if (resolve?.() !== environment) return 'outside-scope'
          if (rule.window && environment && !targets.hasWindow(environment)) return 'no-window'
          return undefined
        } catch {
          // Ein fehlgeschlagener Bestandszugriff darf weitere Beobachter nicht abbrechen.
          return 'access-revoked'
        }
      }
    }
  }
}
