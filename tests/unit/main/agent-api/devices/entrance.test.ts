import { deferred } from '@tests/support/deferred'
import * as v from 'valibot'
import { expect, it, vi } from 'vitest'
import { callerScope, createAgentApiGate } from '@src/main/agent-api'
import { counterStream } from '@tests/fakes/agent-stream'
import { echo, follow, U } from '@tests/support/agent-api-example'

const session = crypto.randomUUID()
const answerInput = {
  session,
  action: { id: session, sequence: 1, decision: 'approve', runId: 'R', requestId: 'Q', actionId: 'A' }
}
function setup() {
  const operation = { ...echo, id: 'sessions.answer', input: v.strictObject({ session: v.string() }) } as const
  const list = { ...echo, id: 'sessions.list', wholeProfile: true } as const
  const watch = { ...follow, id: 'sessions.watch', wholeProfile: true } as const
  const check = vi.fn()
  const run = vi.fn(async () => ({ ok: true, value: { said: 'ok' } }) as const)
  const environmentOpen = vi.fn(async () => true)
  const members = new Set<() => void>()
  const source = counterStream()
  let control = true
  let open = true
  let wait = Promise.resolve()
  const gate = createAgentApiGate({
    devices: {
      recognize: (token) => (token === 'paired' ? { id: 'phone', control, start: false } : undefined),
      onChange(listener) {
        members.add(listener)
        return () => members.delete(listener)
      }
    },
    access: { check, peek: check, onChange: () => ({ dispose: vi.fn() }) },
    operations: [operation, list, watch] as const,
    handlers: {
      'sessions.answer': {
        device: true,
        scope: async (request) => {
          await wait
          return callerScope(request)
        },
        run
      },
      'sessions.list': { device: true, scope: callerScope, run },
      'sessions.watch': { device: true, scope: callerScope, open: async () => source }
    },
    environmentOpen
  })
  const connect = (token = 'paired') =>
    gate.forDevice(token, {
      session: (id) => (id === session ? U : undefined),
      project: () => undefined,
      hasWindow: () => open
    })
  return {
    connect,
    run,
    check,
    environmentOpen,
    source,
    members,
    close() {
      open = false
    },
    delay(until: Promise<void>) {
      wait = until
    },
    revoke() {
      control = false
      for (const listener of members) listener()
    }
  }
}

it('bestimmt die Umgebung aus der Session, ohne Ordner zu öffnen oder Zugriffe anzufragen', async () => {
  const { connect, run, check, environmentOpen, close } = setup()
  const device = connect()
  expect(await connect('wrong').call('sessions.list', {})).toEqual({ reason: 'no-caller' })
  expect(await device.call('sessions.answer', answerInput)).toHaveProperty('ok', true)
  expect(run).toHaveBeenCalledWith(
    expect.objectContaining({ caller: { kind: 'device', id: 'phone', control: true, start: false, environment: U } })
  )
  close()
  expect(await device.call('sessions.answer', answerInput)).toEqual({ reason: 'no-window' })
  expect(await device.call('sessions.list', {})).toHaveProperty('ok', true)
  expect(run).toHaveBeenLastCalledWith(
    expect.objectContaining({ caller: expect.objectContaining({ environment: undefined }) })
  )
  expect(environmentOpen).not.toHaveBeenCalled()
  expect(check).not.toHaveBeenCalled()
})

it('prüft beim Zustellen erneut, auch nach einer wartenden Zielauflösung', async () => {
  const { connect, delay, revoke, run } = setup()
  const pending = deferred<void>()
  delay(pending.promise)
  const answer = connect().call('sessions.answer', answerInput)
  await Promise.resolve()
  revoke()
  pending.resolve()
  expect(await answer).toEqual({ reason: 'access-revoked' })
  expect(run).not.toHaveBeenCalled()
})

it('beendet bei Entzug auch eine laufende Beobachtung des Profils', async () => {
  const { connect, source, members, revoke } = setup()
  const result = await connect().subscribe('sessions.watch', {})
  if ('reason' in result) throw new Error(result.reason)
  const stream = result[Symbol.asyncIterator]()
  await stream.next()
  revoke()
  expect((await stream.next()).value).toMatchObject({ reason: 'access-revoked' })
  expect(members.size).toBe(0)
  expect(source.subscribers()).toBe(0)
})
