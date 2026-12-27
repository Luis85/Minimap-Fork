/** Was ein Handy am Server darf (remote-control/146): jeder gesperrte Weg endet vor dem Dienst, auch mit allen Rechten. */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import table from '@fixtures/remote-control/ways.json'
import { remoteHeaders, remoteItems } from '@src/shared/remote'
import type { RemoteChat } from '@src/main/ports/remote-control'
import { fakeRemoteChat } from '@tests/fakes/remote-chat'
import { pairedDevice } from './paired-device'

const id = crypto.randomUUID()
const request = crypto.randomUUID()
const tails: Record<string, string> = {
  [remoteItems.history]: id + '/5',
  [remoteItems.agent]: id + '/reviewer',
  [remoteItems.pageTicket]: id + '/shop/12',
  [remoteItems.linked]: id + '/ticket/a'
}
/** Gültige Aufträge, damit nicht schon die Form sie abweist. */
const bodies: Record<string, object> = {
  'approve-session': { requestId: 'r', actionId: 'a', runId: 'l' },
  'allow-all': { on: true },
  daily: {},
  events: { change: 'allow' },
  unlink: { link: { kind: 'ticket', id: 'a/1' } },
  rename: { name: 'Neu' },
  // Ohne den gezeigten Stand.
  favorite: { on: true, sequence: undefined },
  move: { beside: crypto.randomUUID(), side: 'before', sequence: undefined }
}

/** Ein Chat, der alles anbietet und jeden Aufruf mitschreibt. */
function recorded() {
  const calls: string[] = []
  const quiet = new Set(['available', 'current', 'onChange', 'follow'])
  const wrap = <T extends object>(part: T, path = ''): T =>
    new Proxy(part, {
      get(target, key, self) {
        const value: unknown = Reflect.get(target, key, self)
        const name = path + String(key)
        if (typeof value === 'function')
          return (...args: unknown[]) => {
            if (!quiet.has(String(key))) calls.push(name)
            return Reflect.apply(value, target, args)
          }
        return value && typeof value === 'object' ? wrap(value, name + '.') : value
      }
    })
  const none = fakeRemoteChat()
  const chat = wrap<RemoteChat>({
    ...none,
    inbox: { ...none.inbox, available: () => true },
    agents: { ...none.agents, available: () => true },
    pulls: { ...none.pulls, available: () => true }
  })
  return { chat, calls }
}

describe('Wege am Server', () => {
  const cleanups: (() => unknown)[] = []
  const { chat, calls } = recorded()
  let device: Awaited<ReturnType<typeof pairedDevice>>
  beforeAll(async () => {
    device = await pairedDevice(chat, cleanups, { control: true, start: true }, undefined, true)
  })
  afterAll(async () => {
    for (const cleanup of cleanups.reverse()) await cleanup()
  })

  const refused = table.ways.filter((entry) => 'refused' in entry && !('shortPath' in entry))

  it.each(refused.map(({ way }) => way))('%s ist gesperrt, bevor ein Dienst etwas davon erfährt', async (way) => {
    const [method = '', path = '', decision] = way.split(' ')
    calls.splice(0)
    const order = decision ? { id, sequence: 1, decision, ...bodies[decision] } : { request, project: id }
    const { status } = await device.call(
      path.endsWith('/') ? path + (tails[path] ?? id) : path,
      method === 'POST' ? order : undefined
    )
    expect(status).toBe(404)
    expect(calls).toEqual([])
  })

  it('lässt Lesen, Schreiben und die eigene wartende Nachricht durch', async () => {
    calls.splice(0)
    expect((await device.call('/sessions')).status).toBe(200)
    await device.call('/chat/' + id)
    await device.call('/prompt', { id, prompt: 'Hallo', sequence: 1 })
    expect(calls).toEqual(['list', 'read', 'send'])
    // Unbekannt, aber gefragt: Der Weg selbst besteht.
    expect((await device.call('/outcome', { request: 'kaputt' })).status).toBe(400)
  })

  it('startet nicht mit „alles erlauben“ und bietet es nicht an, auch nicht mit allen Rechten', async () => {
    const start = vi.fn(async (_order: unknown, authorized: () => boolean) =>
      authorized() ? { reason: 'failed' as const } : { reason: 'changed' as const }
    )
    const own = fakeRemoteChat()
    const offer = {
      worktree: true,
      providers: [
        { id: 'fake', state: 'ready' as const, models: [], profiles: ['ask-first' as const, 'allow-all' as const] }
      ]
    }
    const parts = await pairedDevice(
      { ...own, starts: { ...own.starts, start: start as never, offer: async () => offer } },
      cleanups,
      { control: true, start: true },
      undefined,
      true
    )
    const order = { request: crypto.randomUUID(), project: id, provider: 'fake', model: 'm', effort: null }
    const begin = async (profile: string) =>
      (await parts.call('/start', { ...order, request: crypto.randomUUID(), profile, folder: 'main', prompt: 'x' }))
        .data
    expect(await begin('allow-all')).toBe('{"reason":"changed"}')
    expect(await begin('ask-first')).toBe('{"reason":"failed"}')
    expect((await parts.call('/offer/' + id)).data).not.toContain('allow-all')
  })

  it('nennt dem Handy keine Inbox', async () => {
    const { headers } = await device.follow()
    expect(headers[remoteHeaders.inbox.toLowerCase()]).toBe('false')
    expect(headers[remoteHeaders.pulls.toLowerCase()]).toBe('true')
  })
})
