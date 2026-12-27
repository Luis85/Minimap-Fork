import { afterEach, expect, it, vi } from 'vitest'
import { deviceEntrance } from '@src/main/agent-api/device-entrance'
import { sessionsSend } from '@src/shared/agent-api/operations/native-turns'
import { absolutePath } from '@src/shared/brands'
import { deferred } from '@tests/support/deferred'

afterEach(() => vi.useRealTimers())

const session = '9184a7c7-d9cb-46ff-9dad-0e825ae89725'
const input = { session, sequence: 0, prompt: 'privat' }
function setup() {
  let sharing = true
  const started = deferred<void>()
  const pending = deferred<void>()
  const journal = { seen: vi.fn(), record: vi.fn(), read: vi.fn() }
  const open = deviceEntrance(
    {
      recognize: (token) => (token === 'gekoppelt' ? { id: 'Gerät', control: false, start: false } : undefined),
      onChange: () => () => {}
    },
    {
      journal,
      operations: [sessionsSend],
      async call() {
        started.resolve()
        await pending.promise
        return { ok: true, value: {} }
      },
      subscribe: vi.fn()
    }
  )
  const connect = (token: string) =>
    open(token, {
      sessionId: (id) => (sharing && id === session ? 'dauerhaft' : undefined),
      session: (id) => (sharing && id === session ? absolutePath('/a') : undefined),
      project: () => undefined,
      hasWindow: () => sharing
    })
  return {
    journal,
    connect,
    started: started.promise,
    finish: pending.resolve,
    stop() {
      sharing = false
    }
  }
}

it('erkennt schon den gültigen Zugang ohne folgende Operation und prüft weitere Aufrufe neu', async () => {
  const { connect, journal } = setup()
  connect('fremd')
  expect(journal.seen).not.toHaveBeenCalled()
  const chat = connect('gekoppelt')
  expect(journal.seen.mock.calls).toEqual([['Gerät']])
  await Promise.resolve()
  await chat.call('providers.capabilities', {})
  expect(journal.seen.mock.calls).toEqual([['Gerät'], ['Gerät']])
  expect(journal.record).not.toHaveBeenCalled()
})

it('eine Vormerkung verlängert die Sichtung nicht und behält die zuvor geprüfte Kennung', async () => {
  vi.useFakeTimers({ toFake: ['performance', 'setTimeout', 'clearTimeout'] })
  const { connect, journal, started, finish, stop } = setup()
  const writing = connect('gekoppelt').call('sessions.send', input)
  await started
  await vi.advanceTimersByTimeAsync(120_000)
  expect(journal.seen.mock.calls).toEqual([['Gerät']])
  stop()
  finish()
  expect(await writing).toEqual({ ok: true, value: {} })
  expect(journal.record.mock.calls).toEqual([['Gerät', 'sessions.send', 'dauerhaft', 'ok']])
})

it('eine nicht zugeordnete Kennung gelangt bei Ablehnung nicht ins Protokoll', async () => {
  const { connect, journal } = setup()
  await connect('gekoppelt').call('sessions.send', { ...input, session: 'e09bc5e4-6289-4720-8aa1-1b1a7498e816' })
  expect(journal.record.mock.calls).toEqual([['Gerät', 'sessions.send', undefined, 'outside-scope']])
})
