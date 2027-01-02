import { expect, it, vi } from 'vitest'
import { callerScope, createAgentApiGate, type AnyOperationHandler } from '@src/main/agent-api'
import { sessionsSend } from '@src/shared/agent-api/operations/native-turns'
import { deviceStock, pairOne } from '@tests/support/device-stock'
import { deferred } from '@tests/support/deferred'
import { echo, follow, U } from '@tests/support/agent-api-example'
import { MCP_REPLY_MAX_BYTES } from '@src/shared/mcp/tool-content'
import * as v from 'valibot'

const targets = { session: () => U, project: () => U, hasWindow: () => true }

it.each([true, false])(
  'bricht den im Handler wartenden Auftrag beim Entfernen ab und verwirft dessen Antwort (Wurf %s)',
  async (throws) => {
    const { devices } = deviceStock()
    await devices.start()
    const token = await pairOne(devices)
    const started = deferred<AbortSignal>()
    const ready = deferred<void>()
    const sent = vi.fn()
    const gate = createAgentApiGate({
      devices,
      operations: [sessionsSend] as const,
      access: { check: vi.fn() },
      handlers: {
        'sessions.send': {
          device: true,
          scope: callerScope,
          async run({ signal, input }) {
            started.resolve(signal)
            await ready.promise
            if (throws) signal.throwIfAborted()
            if (!signal.aborted) sent()
            return { ok: true, value: { session: input.session, sequence: 1 } }
          }
        }
      }
    })
    const result = gate.forDevice(token, targets).call('sessions.send', { session: 's', sequence: 0, prompt: 'Warten' })
    const signal = await started.promise
    await devices.revokeAll()
    ready.resolve()
    expect(signal.aborted).toBe(true)
    expect(await result).toEqual({ reason: 'access-revoked' })
    expect(sent).not.toHaveBeenCalled()
  }
)

it('erreicht die aktive Kern-Erweiterung nur über ihre beiden zugelassenen Kennungen', async () => {
  const { devices } = deviceStock()
  await devices.start()
  const token = await pairOne(devices)
  const names = ['list', 'inspect', 'workflow-runs', 'workflow-logs', 'claim', 'watch-state', 'watch-claims'].map(
    (name) => `pull-requests.${name}` as const
  )
  let extension = 'pull-requests'
  let replace = false
  const run = vi.fn(async () => ({ ok: true, value: { said: 'sichtbar' } }) as const)
  // Eine laufende Erweiterung gibt immer dasselbe Objekt; ein anderes heißt für das Tor, dass sie gewechselt hat.
  const handler: AnyOperationHandler = {
    device: true,
    scope: async (request) => {
      if (replace) extension = 'fremd'
      return callerScope(request)
    },
    run
  }
  const gate = createAgentApiGate({
    devices,
    operations: [] as const,
    handlers: {},
    access: { check: vi.fn() },
    contributed: {
      operations: names.map((id) => ({ ...echo, id })),
      extensionOf: () => extension,
      handlerFor: () => handler,
      onChange: () => ({ dispose() {} }),
      instructionsFor: () => []
    }
  })
  const phone = gate.forDevice(token, targets)
  const project = crypto.randomUUID()
  for (const id of names) {
    expect(gate.operations.some((op) => op.id === id)).toBe(true)
    const result = await phone.call(
      id,
      id === 'pull-requests.inspect' ? { project, id: crypto.randomUUID() } : { project }
    )
    if (id === 'pull-requests.list' || id === 'pull-requests.inspect') expect(result).toHaveProperty('ok', true)
    else expect(result).toEqual({ reason: 'no-access' })
  }
  replace = true
  expect(await phone.call('pull-requests.list', { project })).toEqual({ reason: 'extension-off' })
  expect(await phone.call('pull-requests.list', { project })).toEqual({ reason: 'no-access' })
  expect(run).toHaveBeenCalledTimes(2)
})

it.each([false, true])('begrenzt auch die erste Aufnahme am Gerät mit Zusatzrechten %s', async (control) => {
  const watch = { ...follow, id: 'sessions.watch', wholeProfile: true, snapshot: v.string() } as const
  const seen = vi.fn()
  const gate = createAgentApiGate({
    devices: { recognize: () => ({ id: 'A', control, start: false }), onChange: () => () => {} },
    operations: [watch] as const,
    handlers: {
      'sessions.watch': {
        device: true,
        scope: callerScope,
        async open({ canControl }) {
          seen(canControl?.())
          return {
            snapshot: async () => ({ seq: 1, value: 'x'.repeat(MCP_REPLY_MAX_BYTES + 1) }),
            subscribe: () => ({ dispose() {} })
          }
        }
      }
    },
    access: { check: vi.fn(), peek: vi.fn(), onChange: () => ({ dispose() {} }) }
  })
  const result = await gate.forDevice('A', targets).subscribe('sessions.watch', {})
  if ('reason' in result) throw new Error(result.reason)
  expect((await result[Symbol.asyncIterator]().next()).value).toEqual({ reason: 'reply-too-large' })
  expect(seen).toHaveBeenCalledWith(control)
})

it('misst die gleitende Minute unabhängig von Sprüngen der Systemzeit', async () => {
  vi.useFakeTimers({ toFake: ['Date', 'performance'] })
  try {
    const gate = createAgentApiGate({
      devices: { recognize: () => ({ id: 'A', control: false, start: false }), onChange: () => () => {} },
      operations: [sessionsSend] as const,
      access: { check: vi.fn() },
      handlers: {
        'sessions.send': {
          device: true,
          scope: callerScope,
          async run({ input }) {
            return { ok: true, value: { session: input.session, sequence: 1 } }
          }
        }
      }
    })
    const phone = gate.forDevice('A', targets)
    const send = () => phone.call('sessions.send', { session: 's', sequence: 0, prompt: 'Test' })
    for (let i = 0; i < 30; i++) expect(await send()).toHaveProperty('ok', true)
    vi.setSystemTime(Date.now() + 86_400_000)
    vi.advanceTimersByTime(59_999)
    expect(await send()).toEqual({ reason: 'rate-limited' })
    vi.setSystemTime(0)
    vi.advanceTimersByTime(1)
    expect(await send()).toHaveProperty('ok', true)
  } finally {
    vi.useRealTimers()
  }
})
