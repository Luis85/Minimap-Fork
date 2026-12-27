/** Die Sitzungsansichten des gekoppelten Geräts (agenten-zugriff/53). Eine Kennung gilt nur in dieser Freigabe. */
import * as v from 'valibot'
import { sessionsTimeline } from '../../../shared/agent-api/operations/native-turns'
import {
  sessionsGet,
  sessionsList,
  sessionsRead,
  sessionsWatch
} from '../../../shared/agent-api/operations/read-sessions'
import { remoteHistory, remoteRows, remoteView, type RemoteView } from '../../../shared/remote'
import { callerScope, type OperationHandlers } from '../gate'
import type { StreamSource } from '../operation-stream'
import type { DevicePass } from '../device-entrance'

const profile = { input: v.strictObject({}), wholeProfile: true } as const
const before = v.pipe(v.number(), v.safeInteger(), v.minValue(0), v.maxValue(999_999_999))
export const deviceSessionOperations = [
  { ...sessionsList, ...profile, output: remoteRows },
  { ...sessionsWatch, ...profile, snapshot: remoteRows, change: remoteRows },
  { ...sessionsGet, output: remoteView },
  { ...sessionsRead, input: v.strictObject({ ...sessionsGet.input.entries, before }), output: remoteHistory },
  { ...sessionsTimeline, input: sessionsGet.input, snapshot: remoteView, change: remoteView }
] as const

/** Zustand und Änderungen zeigen dieselben Felder. Ein echter Bildschirm gehört allein zu remote.screen. */
async function viewOf(device: DevicePass, id: string): Promise<RemoteView | undefined> {
  const view = await device.targets.sessions?.read(id)
  if (!view || view.terminal) return
  const { control, start } = device.caller
  const shown = { ...view, control }
  if (!control) delete shown.requests
  if (!start) delete shown.continueIn
  if (!start && !control) delete shown.runId
  return shown
}

/** Während der ersten Lesung eingegangene Änderungen folgen ihr. Bei mehreren genügt der neueste ganze Stand. */
function changes<T>(
  device: DevicePass,
  id: string,
  signal: AbortSignal,
  read: () => Promise<T | undefined>
): StreamSource<T, T> {
  let seq = 0
  let pending: Promise<unknown> = Promise.resolve()
  function snapshot() {
    const frame = pending.then(async () => {
      if (signal.aborted || !(await device.allowed()) || device.recheck()) throw new Error('Zugang beendet')
      const value = await read()
      if (value === undefined || signal.aborted || !(await device.allowed()) || device.recheck())
        throw new Error('Ansicht nicht mehr verfügbar')
      return { seq: ++seq, value }
    })
    pending = frame
    return frame
  }
  return {
    snapshot,
    subscribe(report, fail) {
      let dirty = false
      let reading = false
      async function refresh() {
        dirty = true
        if (reading) return
        reading = true
        try {
          while (dirty && !signal.aborted) {
            dirty = false
            const frame = await snapshot()
            if (!signal.aborted) report(frame)
          }
        } catch {
          if (!signal.aborted) fail?.()
        } finally {
          reading = false
        }
      }
      const sessions = device.targets.sessions
      if (!sessions) throw new Error('Sitzungsdienst nicht verfügbar')
      return sessions.watch(id, () => void refresh(), fail)
    }
  }
}

const scope: typeof callerScope = (request) => callerScope(request)
const atDevice = { device: true, scope } as const
export const deviceSessionHandlers: OperationHandlers<typeof deviceSessionOperations> = {
  'sessions.list': {
    ...atDevice,
    async run({ device }) {
      if (!device?.targets.sessions) return { reason: 'unavailable' }
      const value = await device.targets.sessions.list()
      const reason = device.recheck()
      return reason ? { reason } : { ok: true, value }
    }
  },
  'sessions.get': {
    ...atDevice,
    async run({ device, input }) {
      if (!device?.targets.sessions) return { reason: 'unavailable' }
      const value = await viewOf(device, input.session)
      const reason = device.recheck()
      if (reason) return { reason }
      return value ? { ok: true, value } : { reason: 'not-found' }
    }
  },
  'sessions.read': {
    ...atDevice,
    async run({ device, input }) {
      if (!device?.targets.sessions) return { reason: 'unavailable' }
      const value = await device.targets.sessions.earlier(input.session, input.before)
      const reason = device.recheck()
      if (reason) return { reason }
      return value ? { ok: true, value } : { reason: 'no-history' }
    }
  },
  'sessions.watch': {
    ...atDevice,
    async open({ device, signal }) {
      const sessions = device?.targets.sessions
      if (!device || !sessions) return { reason: 'unavailable' }
      return changes(device, '', signal, () => sessions.list())
    }
  },
  'sessions.timeline': {
    ...atDevice,
    async open({ device, input, signal }) {
      if (!device?.targets.sessions) return { reason: 'unavailable' }
      if (device.targets.isTerminal?.(input.session)) return { reason: 'unsupported' }
      return changes(device, input.session, signal, () => viewOf(device, input.session))
    }
  }
}
