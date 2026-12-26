/**
 * Die Stellvertreter der Operationen einer Kern-Erweiterung (agenten-zugriff/24, 38): je Art der passende Handler; der
 * erste Aufruf oder das erste Abonnement startet die Erweiterung, ohne sie heißt es `extension-off`.
 */
import { describe, expect, it, vi } from 'vitest'
import { callerScope } from '@src/main/agent-api'
import { lazyOperations } from '@src/main/ipc/plugins/core-operations'
import { counterStream } from '@tests/fakes/agent-stream'
import { codex, echo, follow, U } from '@tests/support/agent-api-example'

const request = { caller: codex, input: {}, signal: new AbortController().signal }
const scope = { environment: U, pageIncluded: true }

function offered(activate: () => object | undefined) {
  const source = counterStream()
  const { handlers } = lazyOperations({
    extension: { id: 'demo', calls: [] },
    operations: [echo, follow],
    activate,
    make: () => ({
      'demo.echo': { scope: callerScope, run: async () => ({ ok: true, value: { said: 'hi' } }) },
      'demo.follow': { scope: callerScope, open: async () => source }
    }),
    on: undefined,
    core: () => undefined
  })
  const call = handlers['demo.echo']
  const stream = handlers['demo.follow']
  if (!call || !('run' in call) || !stream || !('open' in stream)) throw new Error('falsche Art')
  return { call, stream, source }
}

describe('Stellvertreter einer Kern-Erweiterung', () => {
  it('ein Aufruf bekommt run, ein Strom open; erst die Benutzung startet die Erweiterung', async () => {
    const activate = vi.fn(() => ({}))
    const { call, stream, source } = offered(activate)
    expect(activate).not.toHaveBeenCalled()
    expect(await call.run({ ...request, scope })).toEqual({ ok: true, value: { said: 'hi' } })
    expect(await stream.scope(request)).toEqual(scope)
    expect(await stream.open({ ...request, scope })).toBe(source)
    expect(activate).toHaveBeenCalled()
  })

  it('startet sie nicht, antworten beide extension-off', async () => {
    const { call, stream } = offered(() => undefined)
    const off = { reason: 'extension-off' }
    expect(await call.run({ ...request, scope })).toEqual(off)
    expect(await stream.scope(request)).toEqual(off)
    expect(await stream.open({ ...request, scope })).toEqual(off)
  })
})
