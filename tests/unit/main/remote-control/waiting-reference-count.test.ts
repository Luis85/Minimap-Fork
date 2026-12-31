/** Wechsel vom belegten Ordner zur Pause wegen zu vieler Verweise (native-agent-sessions/127). */
import { expect, it, onTestFinished, vi } from 'vitest'
import * as v from 'valibot'
import { jsonHeldMessages } from '@src/main/adapters/app-data/held-messages'
import { lapsedMessages } from '@src/main/device-sessions/lapsed-messages'
import { waitingMessages, type StartWaiting } from '@src/main/device-sessions/waiting-messages'
import { createSessionOwnership } from '@src/main/providers'
import { createNativeConversation } from '@src/main/sessions/native-conversation'
import { absolutePath } from '@src/shared/brands'
import { remoteWaitingMessages } from '@src/shared/remote/waiting'
import { nativeSnapshot } from '@src/shared/sessions/native-session'
import { memoryAppData } from '@tests/fakes/app-data'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { fakeNativeFolders } from '@tests/fakes/native-folders'

const first = { id: 'eins', text: 'Prüfe die Notizen' }
const second = { id: 'zwei', text: 'Fasse das Ergebnis zusammen' }
const refusal = { referenceCount: 51 }
const paused = { ...refusal, paused: true, why: 'failed' }
const waitingSchema = v.optional(remoteWaitingMessages)

/** Ein freier Chat mit abgeschlossenem Lauf, auf den die Warteschlange ihre automatischen Versuche beziehen kann. */
function setup() {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  const cwd = absolutePath('/projekt')
  const provider = fakeNativeProvider()
  const snapshot = v.parse(nativeSnapshot, {
    sessionId: '027b2e9a-bffc-4d8c-89e2-10665685212b',
    providerId: provider.id,
    accountId: 'local',
    threadId: 'thread',
    sequence: 2,
    phase: 'free',
    lastRun: {
      runId: 'voriger-lauf',
      config: { cwd, model: 'test', effort: null, profile: 'read-only' },
      result: { kind: 'completed' }
    }
  })
  const item = createNativeConversation(
    { kind: 'native', environment: cwd, cwd, conversation: { snapshot, history: [] } },
    provider,
    () => ({ value: true }),
    fakeNativeFolders(),
    () => {},
    createSessionOwnership()
  )
  const held = lapsedMessages(jsonHeldMessages(memoryAppData().appData))
  const queue = waitingMessages(held, { info: vi.fn() })
  const waiting = () => queue.viewOf(item).waiting
  const views: ReturnType<typeof waiting>[] = []
  const subscription = queue.onChanged(() => {
    views.push(waiting())
  })
  onTestFinished(() => {
    subscription.dispose()
    queue.dispose()
    item.dispose()
    vi.useRealTimers()
  })
  const add = ({ id, text }: typeof first, start: StartWaiting) =>
    queue.add(item, { request: id, text, attached: undefined, start })
  return { item, queue, waiting, views, add, runId: snapshot.lastRun?.runId }
}

it('meldet beim Wechsel vom belegten Ordner zur Verweisgrenze jederzeit eine gültige Warteschlange', async () => {
  const { add, views, runId } = setup()
  const start = vi.fn<StartWaiting>().mockResolvedValueOnce('occupied').mockResolvedValue(refusal)
  expect(add(first, start)).toEqual({ value: true })

  await vi.advanceTimersByTimeAsync(0)
  expect(start).toHaveBeenCalledExactlyOnceWith(first.id, undefined)
  expect(views).toContainEqual({ messages: [first], folder: true })

  await vi.advanceTimersByTimeAsync(15_000)
  expect(start).toHaveBeenCalledTimes(2)
  expect(start).toHaveBeenNthCalledWith(2, expect.any(String), runId)
  expect(views.at(-1)).toEqual({ ...paused, messages: [{ ...first, id: start.mock.lastCall?.[0] }] })
  for (const view of views) {
    expect(v.safeParse(waitingSchema, view).success, JSON.stringify(view)).toBe(true)
  }
})

it('lässt die erste Nachricht beim Einreihen pausiert und sendet nach ihrer Rücknahme die nächste', async () => {
  const { add, waiting, queue, item } = setup()
  const startFirst = vi.fn<StartWaiting>().mockResolvedValue(refusal)
  const startSecond = vi.fn<StartWaiting>().mockResolvedValue('sent')
  expect(add(first, startFirst)).toEqual({ value: true })
  await vi.advanceTimersByTimeAsync(0)
  expect(waiting()).toEqual({ ...paused, messages: [first] })

  expect(add(second, startSecond)).toEqual({ value: true })
  expect(waiting()).toEqual({ ...paused, messages: [first, second] })
  await vi.advanceTimersByTimeAsync(3_600_000)
  expect(waiting()).toEqual({ ...paused, messages: [first, second] })
  expect(startFirst).toHaveBeenCalledOnce()
  expect(startSecond).not.toHaveBeenCalled()

  expect(queue.withdraw(item, first.id)).toEqual({ value: true })
  await vi.advanceTimersByTimeAsync(0)
  expect(startFirst).toHaveBeenCalledOnce()
  expect(startSecond).toHaveBeenCalledExactlyOnceWith(second.id, undefined)
  expect(waiting()).toBeUndefined()
})
