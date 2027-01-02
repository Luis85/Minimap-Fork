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
  checkClient,
  grantClient,
  type AgentApiGate
} from '../agent-api'
import type { RemoteHistory, RemoteReceipt } from '../../shared/remote'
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

/** Die Probe hat weder Bilder noch Projekte, Ideen, Inbox oder Berichte; hier nimmt sie nichts an und liefert nichts. */
const nothing: Pick<
  RemoteChat,
  | 'show'
  | 'markRead'
  | 'answer'
  | 'assign'
  | 'image'
  | 'find'
  | 'abouts'
  | 'projects'
  | 'roadmap'
  | 'groups'
  | 'update'
  | 'inbox'
  | 'agents'
  | 'pages'
  | 'ideas'
  | 'works'
> = {
  show: async () => true,
  markRead: async () => true,
  answer: async () => ({ reason: 'gone' }),
  assign: async () => ({ reason: 'gone' }),
  image: async () => undefined,
  find: async () => undefined,
  abouts: {
    ...{ read: async () => undefined, readAtOnce: async () => undefined },
    ...{ linked: async () => undefined, ofAgent: async () => undefined }
  },
  roadmap: async () => undefined,
  projects: { list: () => [], open: async () => ({ reason: 'missing' }) },
  groups: { list: () => [], order: () => ({ reason: 'gone' }) },
  update: () => ({}),
  inbox: {
    available: () => false,
    list: async () => ({ rows: [], projects: [] }),
    read: async () => undefined,
    act: async () => ({ reason: 'missing' })
  },
  agents: {
    available: () => false,
    list: async () => [],
    read: async () => undefined,
    order: async () => ({ reason: 'missing' })
  },
  pages: {
    list: async () => ({ rows: [], projects: [] }),
    read: async () => undefined,
    file: async () => undefined,
    ticket: async () => undefined,
    allow: async () => ({ reason: 'missing' })
  },
  ideas: { place: async () => ({ reason: 'gone' }), publish: async () => ({ reason: 'gone' }) },
  works: { look: async () => ({ reason: 'gone' }), publish: async () => ({ reason: 'gone' }) }
}

/** Nur die Quelle ist nachgestellt. Auch die Probe prüft pro Aufruf das Token und die Rechte am Tor. */
export async function probeChat(current: () => boolean, t: ReturnType<typeof remoteText>) {
  const devices = probeDevices()
  await devices.start()
  const forDevice = composeProbeGate(devices)
  /** Ein Auftrag mit seiner Antwort, so wie die Handyseite einen Verlauf liest. */
  const told = (prompt: string, answer: string): RemoteHistory => ({
    from: 0,
    entries: [
      { kind: 'message', role: 'user', text: prompt },
      { kind: 'message', role: 'assistant', text: answer }
    ]
  })
  let history = told(t.test, t.connected)
  const id = randomUUID()
  const profile = randomUUID()
  // Nur eine Bereichskennung für das Tor. Die Probe öffnet oder erzeugt diesen Ordner nicht.
  const root = v.parse(absolutePathSchema, resolve(id))
  const changed = createStateSource<[]>()
  let sequence = 0
  const sessions: Pick<RemoteChat, 'list' | 'read' | 'earlier' | 'watch'> = {
    list: async () =>
      current() ? [{ id, title: t.test, project: 'Minimap', kind: 'native', provider: '', status: 'free' }] : [],
    read: async (key) => (current() && key === id ? { status: 'free', writable: true, sequence, history } : undefined),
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
            steer: async () => ({ reason: 'unsuited' }),
            act: async () => ({ reason: 'unsuited' }),
            async send(prompt, version): Promise<RemoteReceipt> {
              if (!current() || !valid()) return { reason: 'gone' }
              if (version !== sequence) return { reason: 'changed' }
              sequence++
              history = told(prompt, t.received)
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
        ...nothing,
        grants: grantClient(gate),
        checks: checkClient(gate),
        pulls: {
          ...pullClient(gate, () => false, {
            project: () => undefined,
            combine: () => ({ rows: [], branches: [], projects: [] })
          }),
          waiting: async () => ({ pulls: [], others: [] }),
          sync: async () => ({}),
          readAtOnce: async () => undefined,
          hand: async () => ({ reason: 'missing' })
        }
      },
      () => 'native'
    )
  }
  return { chat: connected(), devices, received: () => sequence > 0 }
}
