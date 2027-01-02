/** Ein Chat, dessen Agent Ereignisse abonniert (remote-control/138), mit gestellter Uhr, Strom und Journal. */
import { vi } from 'vitest'
import { jsonChatWakes } from '@src/main/adapters/app-data/chat-wakes'
import { offerToAgents, type AgentWakes, type RemoteSources } from '@src/main/device-sessions'
import type { WakeFeed } from '@src/main/device-sessions/sources'
import { QUIET_MS } from '@src/main/device-sessions/wakes'
import { eventIdOf } from '@src/shared/brands'
import type { CoreEvent } from '@src/shared/contract/events'
import { openRequests } from '@src/shared/sessions/native-session'
import { memoryAppData } from '@tests/fakes/app-data'
import { fakeFileWatcher } from '@tests/fakes/file-watcher'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { deviceToken } from '../adapters/remote-control/paired-device'
import { root, shared, startable } from './computer'

export const plan = 'plan/reihenfolge.md'
export const checks = 'pull-requests.checks-finished'
export const pull = { environment: root, number: '372', branch: 'feature/x', base: 'main', commit: 'a'.repeat(40) }

/** Ein Strom wie der des Hauptprozesses; das Journal behält alles. */
function eventFeed(now: () => number) {
  const kept: CoreEvent[] = []
  const handlers = new Set<(event: CoreEvent) => void>()
  let boot = 'a'
  const since: WakeFeed['since'] = async (cursor, keep = () => true) => {
    const at = cursor === undefined ? 0 : kept.findIndex(({ id }) => id === cursor) + 1
    if (cursor !== undefined && !at) return { reason: 'expired' }
    const events: CoreEvent[] = []
    for (const event of kept.slice(at)) if (await keep(event)) events.push(event)
    return { events, more: false }
  }
  const feed: WakeFeed = {
    every(handler) {
      handlers.add(handler)
      return () => void handlers.delete(handler)
    },
    since,
    accepts: (name) => !name.startsWith('canvas.')
  }
  return {
    feed,
    /** Das Journal kennt nur noch, was jetzt noch kommt; frühere Cursor sind abgelaufen. */
    forget: () => {
      kept.length = 0
      boot = 'b'
    },
    publish(name: string, payload: object) {
      const event = { name, id: eventIdOf(boot, kept.length + 1), at: now(), payload } as unknown as CoreEvent
      kept.push(event)
      handlers.forEach((handler) => handler(event))
    }
  }
}

export async function wokenChat(own: Partial<RemoteSources> = {}) {
  const provider = fakeNativeProvider('wait')
  provider.capabilities = async () => ({ value: startable })
  const start = vi.spyOn(provider, 'start')
  const disk = { content: 'eins' }
  const watcher = fakeFileWatcher()
  const wakes = jsonChatWakes(memoryAppData().appData)
  const files = {
    list: async () => ({ reason: 'missing' as const }),
    readText: async (_root: unknown, entry: string) =>
      entry.replaceAll('\\', '/') === plan ? { text: disk.content } : { reason: 'missing' as const }
  }
  let now = () => 0
  const events = eventFeed(() => now())
  let agent: AgentWakes | undefined
  const agentWakes = (made: AgentWakes) => void (agent = made)
  const parts = await shared({
    provider,
    sources: { watcher, wakes, files: files as never, events: events.feed, agentWakes, ...own }
  })
  const { sessions, shares, clock, host, stock } = parts
  offerToAgents(sessions, parts.sources, parts.wakesOf)
  const token = await deviceToken(stock)
  now = clock.now
  // Der Aufruf gibt nur auf, wenn ein Test es sagt.
  vi.spyOn(clock, 'wait').mockImplementation(() => new Promise(() => {}))
  await shares.change({ enabled: false })
  await shares.change({ enabled: true })
  const opened = await parts.open()
  await opened.start()
  const { sessionId } = opened
  const item = () => {
    const found = sessions.find(root, sessionId)
    if ('reason' in found) throw Error(found.reason)
    return found.value
  }
  /** Das Handy an der Freigabe, die gerade läuft. */
  const chat = () => host.mock.lastCall![0].withToken(token)
  if (!agent) throw Error('kein Wecken')
  const mine = { environment: root, session: sessionId }
  const id = (await chat().list())[0]!.id
  /** Die Uhr und die Zeitgeber laufen zusammen weiter. */
  const pass = async (ms = QUIET_MS + 1_000) => {
    clock.advance(ms)
    await vi.advanceTimersByTimeAsync(ms)
  }
  const report = (fields: object) => {
    const state = item().snapshot
    if (state.phase !== 'active') throw Error('kein Lauf')
    provider.report(state.sessionId, { runId: state.runId, ...fields })
  }
  const asked = () => {
    const { snapshot } = item()
    return snapshot.phase === 'active' ? openRequests(snapshot).map((request) => ({ ...request, snapshot })) : []
  }
  /** Der Mensch beantwortet die Rückfrage. */
  async function decide(decision: 'approve' | 'deny') {
    await vi.waitFor(() => {
      if (!asked().length) throw Error('keine Frage')
    })
    const { requestId, actionId, subject, snapshot } = asked()[0]!
    return item().answer({ sessionId, runId: snapshot.runId, requestId, actionId, subject, decision })
  }
  const { subscribe: order } = agent
  const subscribe = (part: object) => order({ ...mine, ...part })
  /** Ein Chat, dem der Mensch es erlaubt hat, mit diesen Abos. */
  async function subscribed(...targets: object[]) {
    const [first, ...rest] = targets
    const done = subscribe(first!)
    await decide('approve')
    const all = [await done]
    for (const target of rest) all.push(await subscribe(target))
    return all.map((one) => {
      if ('reason' in one) throw Error(one.reason)
      return one.value.subscription
    })
  }
  return {
    ...parts,
    ...events,
    agent,
    mine,
    id,
    item,
    chat,
    wakes,
    start,
    pass,
    report,
    asked,
    decide,
    subscribe,
    subscribed,
    tool: (part: object) => report({ kind: 'tool', tool: { actionId: 't', provenance: 'provider', ...part } }),
    finish: async () => {
      report({ kind: 'completed' })
      await pass()
    },
    write: (content: string) => {
      disk.content = content
      watcher.at(root + '/plan')?.touch('reihenfolge.md')
    },
    manage: (change: 'allow' | 'forbid' | 'end', subscription?: string) =>
      chat().act({ id, sequence: 0, decision: 'events', change, ...(subscription && { subscription }) }, () => true),
    send: async (prompt: string) => chat().send(id, prompt, (await chat().read(id))!.sequence, () => true),
    view: async () => (await chat().read(id))?.events,
    /** Was nach dem ersten Auftrag an den Agenten ging. */
    prompts: () => start.mock.calls.slice(1).map(([{ prompt }]) => prompt)
  }
}
