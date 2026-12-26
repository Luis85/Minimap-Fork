/**
 * „Den eigenen Chat benennen“ (remote-control/127) mit echten Tokens, echtem Register der Zugriffe und echten nativen
 * Chats: Welcher Chat gemeint ist, sagt nur das Token.
 */
import { describe, expect, it, vi } from 'vitest'
import {
  agentApiHandlers,
  callerOfTokens,
  createAccessRegister,
  createAgentApiGate,
  createSessionTokens
} from '@src/main/agent-api'
import type { RunProvider } from '@src/shared/agent-api/caller'
import { SESSION_AGENT_ID } from '@src/shared/agent-api/caller-tokens'
import { KERNEL_OPERATIONS } from '@src/shared/agent-api/kernel-operations'
import { chatRename } from '@src/shared/agent-api/operations/name-your-own-chat'
import { absolutePath, type SessionId } from '@src/shared/brands'
import { noProposals } from '@tests/fakes/autopilot-proposals'
import { recordingEvents } from '@tests/fakes/event-sink'
import { memoryFiles } from '@tests/fakes/memory-files'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { sid } from '@tests/fakes/session-id'
import { fakeViewWindows } from '@tests/fakes/views'
import { fakeWindowCapture } from '@tests/fakes/window-capture'
import { codex } from '@tests/support/agent-api-example'
import { root, shared, startable } from '../../remote-control/computer'

async function setup() {
  const provider = fakeNativeProvider('wait')
  provider.capabilities = async () => ({ value: startable })
  const { chat, sessions } = await shared({ provider })
  const project = chat.starts.projects()[0]!.id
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
      chats: { rename: (...asked) => sessions.overview.rename(...asked) },
      steering: { steer: async () => 'shown' },
      files: memoryFiles({}),
      nameOf: () => 'Claude'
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
  const ask = (caller: ReturnType<typeof callerIn>, input: unknown) =>
    gate.answer({ operation: 'chat.rename', caller, input, folder: root })
  /** Die Namen am Rechner und auf dem Handy. */
  const computer = () => sessions.overview.list(root).sessions.map(({ id, title }) => [id, title] as const)
  const phone = async () => (await chat.list()).map(({ title }) => title).sort()
  return { access, ask, begin, callerIn, computer, gate, granted, phone, sessions }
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
