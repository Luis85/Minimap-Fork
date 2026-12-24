import { describe, it, expect, vi } from 'vitest'
import type { SessionStatus } from '@src/shared/session'
import { absolutePath } from '@src/shared/brands'
import { catalogueTexts } from '@src/shared/prompts/text-of'
import { sid } from '@tests/fakes/session-id'
import { terminalAccess } from '@src/main/remote-control/terminal'
import { fakeClock } from '@tests/fakes/clock'
import { page } from './native-computer'

/** Ein verbundenes Terminal, dessen Eingabe, Lauf und Verbindung der Test ändert. */
function connected(first: SessionStatus = 'free') {
  const environment = { path: absolutePath('/repo'), name: 'Repo' }
  const owner = page(1)
  const state = { attached: true, value: '', status: first, identity: 'eins' }
  const screen = async () => {
    const line = '─'.repeat(30)
    return {
      rows: [line, '❯ ' + state.value, line].map((text) => ({ text, solid: text })),
      cursorRow: 1,
      cursorColumn: 2 + state.value.length
    }
  }
  const write = vi.fn((data: string) => {
    state.value = data === '\r' ? '' : data.slice(6, -6)
    return true
  })
  const listed = async () => ({ location: 'background' as const, status: state.status })
  const readOnly = { sequence: 0, status: 'free' as const, writable: false, turns: [] }
  const sources = {
    clock: fakeClock(),
    profile: 'test',
    pathPlatform: 'posix' as const,
    registry: { environmentPages: () => [{ page: owner, environment }] },
    permitted: () => true,
    start: { account: () => undefined, worktrees: { available: async () => false, create: vi.fn() } },
    recentEnvironments: () => [],
    promptText: catalogueTexts('de'),
    log: { error: vi.fn() },
    pulls: () => undefined,
    pullSessions: () => undefined,
    list: {
      environmentList: async () => ({ sessions: [], revision: 0 }),
      runningElsewhere: async () => [],
      listedNow: listed,
      listedAfresh: listed,
      sessionInEnvironment: async () => true,
      cwdInEnvironment: async () => undefined,
      sessionHistory: async () => []
    },
    terminals: {
      terminalOwner: () => (state.attached ? owner : undefined),
      terminalForInput: () => ({ identity: state.identity, screen, write }),
      isChanging: () => false,
      beginPrompt: () => true,
      endPrompt: () => {}
    }
  }
  const terminal = terminalAccess(sources, async () => readOnly)
  const access = terminal({ id: sid('a'), cwd: '/repo', archived: false, lastActivity: 1 }, environment, () => true)
  return { access, state, write, readOnly }
}

it('sendet nur an die noch geöffnete Eingabe und lehnt Befehle und doppelte Eingaben ab', async () => {
  const { access, state, write, readOnly } = connected()
  const shown = await access.read()
  expect(shown?.writable).toBe(true)
  expect(await access.send('/exit', shown!.sequence)).toBe(false)
  expect(await access.send('Weiter', shown!.sequence)).toBe(true)
  expect(await access.send('Weiter', shown!.sequence)).toBe(false)
  const next = await access.read()
  state.value = 'Lokal'
  expect(await access.act({ id: 'a', decision: 'key', key: 'enter', sequence: next!.sequence })).toBe(false)
  const updated = await access.read()
  expect(await access.act({ id: 'a', decision: 'key', key: 'escape', sequence: updated!.sequence })).toBe(true)
  state.attached = false
  expect(await access.send('Falsch', next!.sequence)).toBe(false)
  expect(await access.read()).toBe(readOnly)
  expect(write.mock.calls).toEqual([['\x1b[200~Weiter\x1b[201~'], ['\r'], ['\x1b']])
})

describe('Strg+C meint das Laufende, nicht einen Bildschirm', () => {
  type Access = ReturnType<typeof connected>['access']
  const press = (access: Access, key: 'interrupt' | 'enter', sequence: number) =>
    access.act({ id: 'a', decision: 'key', key, sequence })

  it('gilt auch, wenn der Bildschirm inzwischen weiterlief, Enter nicht', async () => {
    const { access, state, write } = connected('running')
    const { sequence } = (await access.read())!
    state.value = 'mehr Ausgabe'
    expect(await press(access, 'enter', sequence)).toBe(false)
    await access.read()
    state.value = 'noch mehr'
    expect(await press(access, 'enter', sequence)).toBe(false)
    expect(await press(access, 'interrupt', sequence)).toBe(true)
    expect(write.mock.calls).toEqual([['\x03']])
    // Ein zweites Strg+C beendete die CLI: Es braucht einen neuen Stand.
    expect(await press(access, 'interrupt', sequence)).toBe(false)
  })

  it.each([
    ['ein anderes Terminal hängt', { identity: 'zwei' }],
    ['der Lauf endete', { status: 'free' as const }]
  ])('gilt nicht mehr, wenn %s', async (_name, change) => {
    for (const readBetween of [false, true]) {
      const { access, state, write } = connected('running')
      const { sequence } = (await access.read())!
      Object.assign(state, change)
      if (readBetween) await access.read()
      expect(await press(access, 'interrupt', sequence)).toBe(false)
      expect(write).not.toHaveBeenCalled()
    }
  })

  it('erkennt auch einen neuen Lauf nach einem beendeten', async () => {
    const { access, state } = connected('running')
    const { sequence } = (await access.read())!
    state.status = 'free'
    await access.read()
    state.status = 'running'
    const now = (await access.read())!
    expect(await press(access, 'interrupt', sequence)).toBe(false)
    state.status = 'needs-you'
    await access.read()
    expect(await press(access, 'interrupt', now.sequence)).toBe(true)
  })
})
