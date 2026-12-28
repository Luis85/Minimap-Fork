import * as v from 'valibot'
import { expect, it, vi } from 'vitest'
import { routeNewSession, type NewSessionRouteDependencies } from '@src/main/ipc/routes/new-session'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { sessionsStart } from '@src/shared/agent-api/operations/manage-sessions'
import { newSession } from '@src/shared/contract/new-session'
import type { WorktreeRequest } from '@src/shared/new-session'
import { fakePage } from '@tests/fakes/connection'
import { routeHarness } from '@tests/support/route-harness'
import { terminalGate } from './terminal-gate'

const base = 'a'.repeat(255)
const terminal = { kind: 'terminal', provider: 'gemini', prompt: 'Prüfe die Ausgabe' }

async function dialog(worktree: WorktreeRequest) {
  const page = fakePage(7)
  const scopes = createConnectionScopes(vi.fn())
  const gate = terminalGate()
  const registry = { environmentOf: () => ({ path: '/repo' }) }
  // Eingangsprüfung und Handler sind echt. Erst unmittelbar vor dem Anlegen des Worktrees halten wir an.
  const launch = vi.fn(async () => ({ reason: 'unavailable' as const }))
  const answer = gate.answer
  const calls = vi
    .spyOn(gate, 'answer')
    .mockImplementation((call) => answer(call.windowStart ? { ...call, windowStart: launch } : call))
  const dependencies = {
    registry,
    operations: { registry, gate, scopeOf: scopes.scopeOf },
    directTerminalFor: () => ({ startCommand: vi.fn() }),
    platform: { id: 'linux' },
    cli: {},
    terminals: { beginStart: () => Object.assign(vi.fn(), { hold: vi.fn() }) },
    worktrees: { locationFolderOf: () => '/repo.worktrees' }
  } as unknown as NewSessionRouteDependencies
  const route = routeHarness((router) => routeNewSession(router, dependencies))
  const request = {
    name: '',
    providerId: 'gemini',
    prompt: terminal.prompt,
    folder: 'src',
    worktree,
    remember: false
  } as const
  try {
    expect(await route.call(newSession.start, { requestId: 1, request }, page)).toMatchObject({ ok: false })
    expect(launch).toHaveBeenCalledOnce()
    expect(calls).toHaveBeenCalledOnce()
    return calls.mock.calls[0]![0].input
  } finally {
    scopes.dispose()
  }
}

it('nennt am Tor den Unterordner im bestehenden Worktree des Dialogs', async () => {
  const input = await dialog({ kind: 'existing', path: '/repo.worktrees/dev' })
  expect(input).toEqual({ ...terminal, directory: '/repo.worktrees/dev/src' })
})

it('übernimmt für einen neuen Worktree den Basis-Ref mit 255 Zeichen und den Unterordner', async () => {
  const input = await dialog({ kind: 'new', base, short: 'abc1', prepares: true })
  expect(input).toEqual({ ...terminal, directory: 'src', worktree: { base, short: 'abc1' } })
})

it.each(['', base + 'a'])('lehnt einen leeren oder zu langen Basis-Ref am Tor ab (Fall %#)', (ref) => {
  const input = { ...terminal, worktree: { base: ref, short: 'abc1' } }
  expect(v.safeParse(sessionsStart.input, input).success).toBe(false)
})
