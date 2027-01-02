/** Steht der Auftrag einer wartenden Nachricht schon im Verlauf, beginnt er nie von selbst ein zweites Mal (remote-control/580). */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { memoryChatFiles } from '@tests/fakes/native-history'
import { root } from './computer'
import { sentOnce, started } from './waiting-restart.testutil'

beforeEach(() => void vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }))
afterEach(() => void vi.useRealTimers())

const LONG = 10 * 60_000

/** Ein genanntes Ticket; den Titel liest der Rechner bei jedem Versuch neu. */
function ticket(title: string) {
  const item = { kind: 'minimap-item', item: 'ticket', id: 'a/01', title, project: root } as const
  return {
    attached: { mentions: [{ kind: 'ticket' as const, id: 'a/01' }] },
    mentions: { resolve: async () => ({ value: { items: [item], named: [] } }) }
  }
}

it('fragt nach, wenn das genannte Ticket seit der Übergabe anders heißt', async () => {
  const { data, sessionId } = await sentOnce(ticket('Alter Titel'))
  const { sessions, start, send } = await started(data, ticket('Neuer Titel'))
  const waiting = send(sessionId)
  await vi.advanceTimersByTimeAsync(LONG)
  // Der erste Start übergab ihn schon einmal; dabei bleibt es.
  expect(start).not.toHaveBeenCalled()
  expect(waiting()).toMatchObject({ unclear: true, messages: [{ id: 'eins' }] })
  sessions.dispose()
})

it('fragt nach, wenn diese Fassung die Verweise des Auftrags nicht kennt und sein Beleg fehlt', async () => {
  const { data, sessionId, receipts } = await sentOnce()
  const files = memoryChatFiles(data)
  files.remove(receipts)
  const names = files.names()
  if ('reason' in names) throw Error(names.reason)
  let changed = 0
  for (const name of names.value) {
    const read = files.read(name)
    if ('reason' in read || !read.value?.includes('"kind":"attachment"')) continue
    files.write(name, read.value.replaceAll('"kind":"attachment"', '"kind":"hologramm"'))
    changed += 1
  }
  expect(changed).toBeGreaterThan(0)
  const { sessions, start, send, itemOf } = await started(data)
  expect(itemOf(sessionId).entry.conversation.history.at(-1)).toMatchObject({ commandId: 'eins', references: [] })
  const waiting = send(sessionId)
  await vi.advanceTimersByTimeAsync(LONG)
  expect(start).not.toHaveBeenCalled()
  expect(waiting()).toMatchObject({ unclear: true, messages: [{ id: 'eins' }] })
  sessions.dispose()
})

it('fragt auch dann nach, wenn den Chat beim Nachsehen gerade der Autopilot hält', async () => {
  const { data, sessionId } = await sentOnce()
  let isHeld = true
  const { sessions, start, send } = await started(data, { held: async () => isHeld })
  const waiting = send(sessionId)
  await vi.advanceTimersByTimeAsync(1_000)
  isHeld = false
  await vi.advanceTimersByTimeAsync(LONG)
  expect(start).not.toHaveBeenCalled()
  expect(waiting()).toMatchObject({ unclear: true, messages: [{ id: 'eins' }] })
  sessions.dispose()
})

it('gilt als angekommen, wenn der Auftrag nachweislich begann, auch mit neuem Titel', async () => {
  const { data, sessionId } = await sentOnce(ticket('Alter Titel'))
  const { sessions, start, send, itemOf } = await started(data, ticket('Neuer Titel'))
  const { history } = itemOf(sessionId).entry.conversation
  const begun = history[0]!.events.find(({ kind }) => kind === 'started')!
  history.at(-1)!.events.push({ ...begun, sequence: 99 })
  const waiting = send(sessionId)
  await vi.advanceTimersByTimeAsync(1_000)
  expect(start).not.toHaveBeenCalled()
  expect(waiting()).toBeUndefined()
  sessions.dispose()
})

it('schickt eine abgelehnte, die nicht im Verlauf steht, weiter von selbst unter neuer Kennung', async () => {
  const { data, sessionId } = await sentOnce()
  const { sessions, start, send, itemOf } = await started(data)
  const { history } = itemOf(sessionId).entry.conversation
  // Hier ging sie noch nie hinaus.
  history.splice(
    history.findIndex(({ commandId }) => commandId === 'eins'),
    1
  )
  start.mockResolvedValueOnce({ reason: 'unavailable' })
  const waiting = send(sessionId)
  await vi.advanceTimersByTimeAsync(LONG)
  expect(start).toHaveBeenCalledTimes(2)
  expect(waiting()).toBeUndefined()
  const sent = history.filter(({ prompt }) => prompt === 'Weiter')
  expect(sent).toHaveLength(1)
  expect(sent[0]!.commandId).not.toBe('eins')
  sessions.dispose()
})
