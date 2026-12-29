import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import * as v from 'valibot'
import { absolutePathSchema } from '../../shared/brands'
import type { remoteText } from '../../shared/i18n/remote'
import { createStateSource } from '../page/state-source'
import {
  createDevices,
  sessionClient,
  writeClient,
  startClient,
  pullClient,
  grantClient,
  type AgentApiGate
} from '../agent-api'
import type { RemoteReceipt } from '../../shared/remote'
import type { RemoteChat } from '../ports/remote-control'
import { composeProbeGate } from './agent-api-parts'

/** Die Geräte der Probe, nur im Speicher: Sie enden mit ihr, und der Bestand der App bleibt unberührt. */
function probeDevices() {
  const ok = { ok: true } as const
  return createDevices({
    file: { read: async () => [], write: async () => ok, moveOld: async () => 'none' },
    journal: { give: () => ok, take: () => {}, owes: () => false, devices: () => new Map() },
    now: Date.now,
    log: { warn: () => {}, error: () => {} },
    changes: createStateSource()
  })
}

/** Nur die Quelle ist nachgestellt. Auch die Probe prüft pro Aufruf das Token und die Rechte am Tor. */
export async function probeChat(current: () => boolean, t: ReturnType<typeof remoteText>) {
  const devices = probeDevices()
  await devices.start()
  const forDevice = composeProbeGate(devices)
  const turns = [{ prompt: t.test, answer: t.connected }]
  const id = randomUUID()
  const profile = randomUUID()
  // Nur eine Bereichskennung für das Tor. Die Probe öffnet oder erzeugt diesen Ordner nicht.
  const root = v.parse(absolutePathSchema, resolve(id))
  const changed = createStateSource<[]>()
  let sequence = 0
  const sessions: Pick<RemoteChat, 'list' | 'read' | 'earlier' | 'watch'> = {
    list: async () =>
      current() ? [{ id, title: t.test, project: 'Minimap', kind: 'native', provider: '', status: 'free' }] : [],
    read: async (key) =>
      current() && key === id ? { status: 'free', writable: true, sequence, turns: [...turns] } : undefined,
    earlier: async () => undefined,
    watch: (_, notify) => changed.on(notify)
  }
  function withToken(token: string): RemoteChat {
    return connected(
      forDevice(token, {
        sessions,
        session: (key) => (current() && key === id ? root : undefined),
        project: () => undefined,
        projects: () => [],
        hasWindow: current,
        writer(key, valid) {
          if (key !== id || !current()) return
          return {
            read: () => sessions.read(key),
            canSteer: () => false,
            steer: async () => ({ reason: 'unsuited' }),
            act: async () => ({ reason: 'unsuited' }),
            async send(prompt, version): Promise<RemoteReceipt> {
              if (!current() || !valid()) return { reason: 'gone' }
              if (version !== sequence) return { reason: 'changed' }
              sequence++
              turns.splice(0, 1, { prompt, answer: t.received })
              changed.emit()
              return { value: true }
            }
          }
        }
      })
    )
  }
  function connected(gate?: ReturnType<AgentApiGate['forDevice']>): RemoteChat {
    return sessionClient(
      gate,
      {
        ...sessions,
        id: profile,
        current,
        withToken,
        ...writeClient(gate, () => 'sessions.send'),
        starts: startClient(gate),
        grants: grantClient(gate),
        pulls: pullClient(gate, () => false, { project: () => undefined, combine: () => ({ rows: [], projects: [] }) })
      },
      () => 'native'
    )
  }
  return { chat: connected(), devices, received: () => sequence > 0 }
}
