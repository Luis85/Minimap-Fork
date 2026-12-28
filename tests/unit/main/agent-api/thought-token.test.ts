/** E266: Ein Gedanke hat eine Session und ein Ende, aber keinen eigenen Lauf und nur Lesezugriff im Projekt. */
import * as v from 'valibot'
import { expect, it, vi } from 'vitest'
import {
  callerOfTokens,
  callerScope,
  createAgentApiGate,
  createSessionTokens,
  sessionVariables
} from '@src/main/agent-api'
import { AGENT_TOKEN_VARIABLE, profileAgentId } from '@src/shared/agent-api/caller-tokens'
import { sid } from '@tests/fakes/session-id'
import { echo, peek, U } from '@tests/support/agent-api-example'

const interaction = { ...echo, id: 'interactions.capabilities', callers: 'own-runs' } as const
const write = { ...echo, id: 'demo.write', effect: 'write' } as const
const assistant = v.parse(profileAgentId, 'assistant')

function setup(canonical = async (path: string): Promise<string | undefined> => path) {
  const tokens = createSessionTokens(undefined, {
    canonical,
    platform: 'posix',
    rootsOf: () => ['/u-work', '/u/branch']
  })
  const issued = sessionVariables(tokens, () => U, assistant)({ cwd: U, sessionId: sid('gedanke') })!
  const agentToken = issued.variables[AGENT_TOKEN_VARIABLE]!
  const caller = callerOfTokens({ sessions: tokens, clients: { recognize: () => undefined } }, { agentToken }, 'mcp')
  const seen = vi.fn()
  const run = async ({ signal }: { signal: AbortSignal }) => {
    await seen(signal)
    return { ok: true, value: { said: 'hi' } } as const
  }
  const check = vi.fn(() => ({ ok: true, level: 'control' }) as const)
  const gate = createAgentApiGate({
    operations: [echo, interaction, write, peek] as const,
    handlers: {
      'demo.echo': { scope: callerScope, run },
      'interactions.capabilities': { scope: callerScope, run },
      'demo.write': { scope: callerScope, run },
      'demo.peek': { scope: callerScope, run: async () => ({ ok: true, value: { width: 1 } }) }
    },
    access: { check }
  })
  const ask = (folder?: string, operation: string = echo.id) =>
    gate.answer({ caller, operation, input: { text: 'hi' }, folder })
  return { ask, caller, seen, check, gate, tokens, end: issued.end }
}

it('erkennt nur den Projektordner, keinen Worktree, fremden oder fehlenden Ordner', async () => {
  const { ask, check, tokens } = setup()
  expect(tokens.runs()).toEqual([])
  for (const folder of [undefined, '/v', '/u-work', '/u/branch', '/u/branch/src']) {
    expect(await ask(folder)).toEqual({ reason: 'outside-scope' })
  }
  expect(check).not.toHaveBeenCalled()
  expect(await ask(U)).toMatchObject({ ok: true })
})

it('bindet den kanonischen Ordner beim Ausgeben des Tokens', async () => {
  let target = '/projekt'
  const { ask } = setup(async (path) => (path === U ? target : path))
  target = '/fremd'
  expect(await ask(U)).toEqual({ reason: 'outside-scope' })
  expect(await ask('/projekt')).toMatchObject({ ok: true })
})

it('sieht auch mit Steuern nur Leseoperationen und erreicht keine Interaktionsseite', async () => {
  const { ask, check, gate, caller } = setup()
  expect(gate.available(caller).map(({ id }) => id)).toEqual([echo.id])
  for (const operation of [interaction.id, peek.id, write.id]) {
    expect(await ask(U, operation)).toEqual({ reason: 'no-access' })
  }
  expect(check).not.toHaveBeenCalled()
})

it('das Ende widerruft auch einen bereits wartenden Aufruf', async () => {
  const { ask, end, seen } = setup()
  seen.mockImplementationOnce(
    (signal: AbortSignal) =>
      new Promise<void>((resolve) => signal.addEventListener('abort', () => resolve(), { once: true }))
  )
  const pending = ask(U)
  await vi.waitFor(() => expect(seen).toHaveBeenCalledOnce())
  end()
  expect(seen.mock.calls[0]![0].aborted).toBe(true)
  expect(await pending).toEqual({ reason: 'access-revoked' })
  expect(await ask(U)).toEqual({ reason: 'access-revoked' })
})
