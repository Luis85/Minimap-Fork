/**
 * „Den eigenen Chat benennen“ (remote-control/127) und wecken lassen (138) mit echten Tokens, echtem Register der Zugriffe und echten nativen
 * Chats: Welcher Chat gemeint ist, sagt nur das Token.
 */
import { describe, expect, it, vi } from 'vitest'
import {
  type AgentApiHandlerParts,
  agentApiHandlers,
  callerOfTokens,
  createAccessRegister,
  createAgentApiGate,
  createSessionTokens
} from '@src/main/agent-api'
import type { RunProvider } from '@src/shared/agent-api/caller'
import { SESSION_AGENT_ID } from '@src/shared/agent-api/caller-tokens'
import { KERNEL_OPERATIONS } from '@src/shared/agent-api/kernel-operations'
import { chatBranch } from '@src/shared/agent-api/operations/branch-your-own-chat'
import { chatRename } from '@src/shared/agent-api/operations/name-your-own-chat'
import { absolutePath, type SessionId } from '@src/shared/brands'
import { noServices } from '@tests/fakes/agent-board'
import { noCatalog } from '@tests/fakes/agent-catalog'
import { noProposals } from '@tests/fakes/autopilot-proposals'
import { noChats } from '@tests/fakes/own-chat'
import { windowlessCore } from '@tests/fakes/core-status'
import { recordingEvents } from '@tests/fakes/event-sink'
import { memoryFiles } from '@tests/fakes/memory-files'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { sid } from '@tests/fakes/session-id'
import { fakeViewWindows } from '@tests/fakes/views'
import { fakeWindowCapture } from '@tests/fakes/window-capture'
import { codex } from '@tests/support/agent-api-example'
import { root, shared, startable } from '../../remote-control/computer'

async function setup() {
  const branch = vi.fn<AgentApiHandlerParts['chats']['branch']>(async () => ({ value: { chat: 'neu' } }))
  const requestPages = vi.fn<AgentApiHandlerParts['chats']['requestPages']>(async () => ({ value: { allowed: true } }))
  const links = vi.fn<AgentApiHandlerParts['chats']['links']>(async () => ({ value: { links: [] } }))
  const wakes = {
    subscribe: vi.fn(async () => ({ value: { subscription: 'abo', until: 'bald' } })),
    list: () => ({ value: { allowed: true, subscriptions: [] } }),
    unsubscribe: () => ({ value: { ended: 0 } }),
    schedule: vi.fn(async () => ({ value: { at: 'bald' } })),
    scheduled: () => ({ value: { allowed: true } }),
    unschedule: () => ({ value: { ended: false } })
  }
  const provider = fakeNativeProvider('wait')
  provider.capabilities = async () => ({ value: startable })
  const { chat, sessions } = await shared({ provider })
  const project = (await chat.starts.projects())[0]!.id
  const begin = async (prompt: string) => {
    const order = { request: crypto.randomUUID(), project, provider: 'fake', model: 'm', effort: null, prompt }
    const started = await chat.starts.start({ ...order, profile: 'ask-first', folder: 'main' }, () => true)
    if ('reason' in started) throw new Error(started.reason)
    return started.row
  }
  const granted = vi.fn()
  const access = createAccessRegister({
    now: () => 1_000,
    timer: () => ({ dispose: () => {} }),
    events: { ...recordingEvents(), publish: granted },
    platform: 'posix',
    preGranted: () => ({})
  })
  const tokens = createSessionTokens(undefined, { canonical: async (path) => absolutePath(path), platform: 'posix' })
  const gate = createAgentApiGate({
    operations: KERNEL_OPERATIONS,
    handlers: agentApiHandlers({
      views: fakeViewWindows().views,
      capture: fakeWindowCapture().capture,
      ecsModel: () => undefined,
      autopilots: noProposals,
      chats: {
        ...noChats,
        rename: (...asked) => sessions.overview.rename(...asked),
        branch,
        requestPages,
        links,
        wakes: () => wakes
      },
      steering: { steer: async () => 'shown' },
      files: memoryFiles({}),
      nameOf: () => 'Claude',
      core: windowlessCore(),
      services: noServices,
      catalog: noCatalog
    }),
    access
  })
  const callerIn = (sessionId?: SessionId, provider: RunProvider = 'claude') => {
    const run = { provider, workdir: root, runId: 'lauf' }
    const { token } = tokens.issue({
      agentId: SESSION_AGENT_ID,
      environment: root,
      run,
      ...(sessionId && { sessionId })
    })
    return callerOfTokens({ sessions: tokens, clients: { recognize: () => undefined } }, { agentToken: token }, 'cli')
  }
  const ask = (caller: ReturnType<typeof callerIn>, input: unknown, operation = 'chat.rename') =>
    gate.answer({ operation, caller, input, folder: root })
  /** Die Namen am Rechner und auf dem Handy. */
  const computer = () => sessions.overview.list(root).sessions.map(({ id, title }) => [id, title] as const)
  const phone = async () => (await chat.list()).map(({ title }) => title).sort()
  return { access, ask, begin, branch, callerIn, computer, gate, granted, links, phone, requestPages, sessions, wakes }
}

const idOf = (rows: readonly (readonly [SessionId, string | undefined])[], title: string) =>
  rows.find(([, shown]) => shown === title)![0]

describe('chat.rename', () => {
  it('benennt den Chat des Tokens ohne Rückfrage; Rechner und Handy zeigen den Namen sofort', async () => {
    const { ask, begin, callerIn, computer, granted, phone, sessions } = await setup()
    await begin('Plane die Woche')
    await begin('Schreibe Tests')
    const own = idOf(computer(), 'Plane die Woche')
    const told = vi.fn()
    sessions.overview.follow(root, told)
    await expect(ask(callerIn(own), { name: '  Projekt  leitung ' })).resolves.toEqual({
      ok: true,
      value: { name: 'Projekt leitung' }
    })
    expect(told).toHaveBeenCalledOnce()
    expect(idOf(computer(), 'Projekt leitung')).toBe(own)
    expect(await phone()).toEqual(['Projekt leitung', 'Schreibe Tests'])
    // Kein Zugriff wurde angefragt oder erteilt.
    expect(granted).not.toHaveBeenCalled()
  })

  it('nimmt keine andere Session an, unter keinem Feldnamen', async () => {
    const { ask, begin, callerIn, computer } = await setup()
    await begin('Plane die Woche')
    await begin('Schreibe Tests')
    const before = computer()
    const own = callerIn(idOf(before, 'Plane die Woche'))
    const other = idOf(before, 'Schreibe Tests')
    for (const field of ['session', 'sessionId', 'id', 'chat', 'environment'])
      await expect(ask(own, { name: 'Fremd', [field]: other }), field).resolves.toMatchObject({
        reason: 'invalid-input',
        detail: { rule: 'unknown_field' }
      })
    expect(computer()).toEqual(before)
  })

  it('ohne eigenen nativen Chat ein geschlossener Grund', async () => {
    const { ask, begin, callerIn, computer, gate } = await setup()
    await begin('Plane die Woche')
    const before = computer()
    // Eine Session im Terminal und ein Lauf, der seine Session nicht nennt.
    await expect(ask(callerIn(sid('terminal'), 'codex'), { name: 'A' })).resolves.toEqual({ reason: 'no-own-chat' })
    await expect(ask(callerIn(), { name: 'A' })).resolves.toEqual({ reason: 'no-own-chat' })
    // Ein fremder Client und ein eigener Agent ohne Lauf sehen sie nicht einmal.
    const foreign = { ...codex, environment: root }
    await expect(ask(foreign, { name: 'A' })).resolves.toEqual({ reason: 'no-access' })
    expect(gate.available(foreign).map(({ id }) => id)).not.toContain('chat.rename')
    expect(computer()).toEqual(before)
  })

  it.each([
    ['', 'not_empty'],
    ['   ', 'not_empty'],
    ['Eins\nZwei', 'pattern'],
    ['Eins\r\nZwei', 'pattern'],
    ['Eins\u2028Zwei', 'pattern'],
    ['x'.repeat(1_001), 'too_long']
  ])('weist %j mit Grund ab', async (name, rule) => {
    const { ask, begin, callerIn, computer } = await setup()
    await begin('Plane die Woche')
    const before = computer()
    await expect(ask(callerIn(before[0]![0]), { name })).resolves.toEqual({
      reason: 'invalid-input',
      detail: { path: '/name', rule }
    })
    expect(computer()).toEqual(before)
  })

  it('meldet, wenn sich der Name nicht sichern ließ', async () => {
    const { ask, begin, callerIn, computer, sessions } = await setup()
    await begin('Plane die Woche')
    vi.spyOn(sessions.overview, 'rename').mockReturnValue({ reason: 'failed' })
    await expect(ask(callerIn(computer()[0]![0]), { name: 'A' })).resolves.toEqual({ reason: 'unavailable' })
  })

  it('sagt dem Modell, dass nur der Mensch darum bittet', () => {
    expect(chatRename.description).toContain('only when the human asks')
  })
})

describe('chat.branch', () => {
  it('zweigt aus dem Chat des Tokens ab und nimmt keine andere Session an', async () => {
    const { ask, branch, callerIn } = await setup()
    const own = sid('eigener')
    const task = 'Schreibe Tests'
    await expect(ask(callerIn(own), { task }, 'chat.branch')).resolves.toEqual({ ok: true, value: { chat: 'neu' } })
    expect(branch).toHaveBeenCalledWith({ environment: root, session: own, task })
    for (const field of ['session', 'sessionId', 'chat', 'from', 'environment'])
      await expect(ask(callerIn(own), { task, [field]: 'fremd' }, 'chat.branch'), field).resolves.toMatchObject({
        reason: 'invalid-input'
      })
    expect(branch).toHaveBeenCalledOnce()
  })

  it('ohne eigenen Chat und ohne Aufgabe beginnt nichts', async () => {
    const { ask, branch, callerIn } = await setup()
    await expect(ask(callerIn(), { task: 'A' }, 'chat.branch')).resolves.toEqual({ reason: 'no-own-chat' })
    await expect(ask({ ...codex, environment: root }, { task: 'A' }, 'chat.branch')).resolves.toEqual({
      reason: 'no-access'
    })
    await expect(ask(callerIn(sid('eigener')), { task: '  ' }, 'chat.branch')).resolves.toMatchObject({
      reason: 'invalid-input'
    })
    expect(branch).not.toHaveBeenCalled()
  })

  it('sagt dem Modell, wofür es ist und was in die Aufgabe gehört', () => {
    expect(chatBranch.description).toContain('larger, self-contained task')
    expect(chatBranch.description).toContain('put everything it needs into the task')
  })
})

describe('chat.subscribe', () => {
  it('nimmt den Chat nur aus dem Token und reicht Ereignis und Filter weiter', async () => {
    const { ask, begin, callerIn, computer, wakes } = await setup()
    await begin('Plane die Woche')
    const own = computer()[0]![0]
    const order = { event: 'pull-requests.checks-finished', where: { number: '12' } }
    expect(await ask(callerIn(own), order, 'chat.subscribe')).toEqual({
      ok: true,
      value: { subscription: 'abo', until: 'bald' }
    })
    expect(wakes.subscribe).toHaveBeenCalledExactlyOnceWith({ ...order, environment: root, session: own })
    expect(await ask(callerIn(own), { ...order, session: 'andere' }, 'chat.subscribe')).toMatchObject({
      reason: 'invalid-input'
    })
    expect(await ask(callerIn(own), { ...order, days: 8 }, 'chat.subscribe')).toMatchObject({ reason: 'invalid-input' })
    expect(await ask(callerIn(own), {}, 'chat.subscriptions')).toMatchObject({ ok: true })
    expect(await ask(callerIn(own), {}, 'chat.unsubscribe')).toEqual({ ok: true, value: { ended: 0 } })
    expect(await ask(callerIn(), order, 'chat.subscribe')).toMatchObject({ reason: 'no-own-chat' })
  })
})

describe('chat.schedule', () => {
  it('legt nur den Chat aus dem Token wieder vor, zeigt und nimmt es zurück', async () => {
    const { ask, begin, callerIn, computer, wakes } = await setup()
    await begin('Plane die Woche')
    const own = computer()[0]![0]
    const order = { minutes: 30, reason: 'Migration ansehen' }
    expect(await ask(callerIn(own), order, 'chat.schedule')).toEqual({ ok: true, value: { at: 'bald' } })
    expect(wakes.schedule).toHaveBeenCalledExactlyOnceWith({ ...order, environment: root, session: own })
    for (const wrong of [{ ...order, session: 'andere' }, { ...order, reason: ' \n' }, { minutes: 30 }])
      expect(await ask(callerIn(own), wrong, 'chat.schedule')).toMatchObject({ reason: 'invalid-input' })
    expect(await ask(callerIn(own), {}, 'chat.scheduled')).toEqual({ ok: true, value: { allowed: true } })
    expect(await ask(callerIn(own), {}, 'chat.unschedule')).toEqual({ ok: true, value: { ended: false } })
    expect(await ask(callerIn(), order, 'chat.schedule')).toMatchObject({ reason: 'no-own-chat' })
  })
})

describe('chat.request-pages', () => {
  it('bittet nur im Chat aus dem Token, nimmt keine Angaben an und nennt den Grund der Ablehnung', async () => {
    const { ask, begin, callerIn, computer, requestPages } = await setup()
    await begin('Plane die Woche')
    const own = computer()[0]![0]
    expect(await ask(callerIn(own), {}, 'chat.request-pages')).toEqual({ ok: true, value: { allowed: true } })
    expect(requestPages).toHaveBeenCalledExactlyOnceWith({ environment: root, session: own })
    expect(await ask(callerIn(own), { project: 'fremd' }, 'chat.request-pages')).toMatchObject({
      reason: 'invalid-input'
    })
    requestPages.mockResolvedValueOnce({ reason: 'declined' })
    expect(await ask(callerIn(own), {}, 'chat.request-pages')).toEqual({ reason: 'declined' })
    expect(await ask(callerIn(), {}, 'chat.request-pages')).toMatchObject({ reason: 'no-own-chat' })
    expect(requestPages).toHaveBeenCalledTimes(2)
  })
})

describe('chat.links', () => {
  it('verknüpft nur den Chat aus dem Token und nimmt keine fremde Session an', async () => {
    const { ask, begin, callerIn, computer, links } = await setup()
    await begin('Plane die Woche')
    const own = computer()[0]![0]
    const link = { kind: 'ticket', id: 'chat/01' }
    expect(await ask(callerIn(own), { link }, 'chat.links')).toEqual({ ok: true, value: { links: [] } })
    expect(links).toHaveBeenCalledExactlyOnceWith({ environment: root, session: own, link })
    for (const input of [
      { link, session: 'fremd' },
      { link: { kind: 'commit', id: 'x' } },
      { link: { kind: 'epic', id: ' ' } }
    ])
      expect(await ask(callerIn(own), input, 'chat.links')).toMatchObject({ reason: 'invalid-input' })
    expect(await ask(callerIn(), {}, 'chat.links')).toMatchObject({ reason: 'no-own-chat' })
    expect(links).toHaveBeenCalledOnce()
  })
})
