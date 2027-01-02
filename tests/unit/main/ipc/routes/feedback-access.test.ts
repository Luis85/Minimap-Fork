/** Die Anmeldung am Router und die Gültigkeit eines Aufrufs bis zur Freigabe am Tor (release/08). */
import { expect, it, vi } from 'vitest'
import { feedback as api } from '@src/shared/contract/feedback'
import { deferred } from '@tests/support/deferred'
import { fakePage } from '@tests/fakes/connection'
import { fields, valueOf } from '../../agent-api/feedback.testutil'
import { closed, delayScope, setup } from './feedback.testutil'

it('begrenzt eine Anmeldung auf ihr Fenster und verweigert späte Eingaben, Löschungen und Abmeldungen', async () => {
  const { page, leave, call, begin } = setup()
  const { registration, ref } = await begin()
  const other = fakePage(2)
  const fresh = valueOf(await call(api.open, undefined, other))
  expect(await call(api.read, { registration, id: ref.id }, other)).toEqual(closed)
  expect(await call(api.close, { registration }, other)).toBe(false)
  const current = valueOf(await call(api.open, undefined, page))
  expect(await call(api.save, { registration, sequence: 1, edit: { fields } }, page)).toEqual(closed)
  expect(await call(api.remove, { registration, ref }, page)).toEqual(closed)
  expect(await call(api.close, { registration }, page)).toBe(false)
  expect(leave.registration(page)).toBe(current.registration)
  expect(leave.registration(other)).toBe(fresh.registration)
  const edit = { ref, fields: { ...fields, title: 'Anders' } }
  const updated = valueOf(await call(api.save, { registration: fresh.registration, sequence: 1, edit }, other))
  expect(
    await call(api.save, { registration: current.registration, sequence: 1, edit: { ref, fields } }, page)
  ).toEqual({
    reason: 'feedback-changed'
  })
  expect(await call(api.read, { registration: current.registration, id: ref.id }, page)).toEqual({ value: updated })
})

it('meldet jeden Fensterkanal einmal an und reicht nur die vorgesehenen Daten ans Tor', async () => {
  const { page, registered, begin, call, answer } = setup()
  for (const entry of Object.values(api)) {
    expect(entry.clients).toEqual(['window'])
    expect(registered.get(entry.channel)).toBe(1)
  }
  const { registration, ref } = await begin()
  valueOf(await call(api.read, { registration, id: ref.id }, page))
  valueOf(await call(api.list, { registration }, page))
  valueOf(await call(api.remove, { registration, ref }, page))
  const sent = answer.mock.calls.map(([{ operation, input, caller }]) => {
    expect(caller).toEqual({ kind: 'owner', window: page.id })
    return { operation, input }
  })
  expect(sent).toEqual([
    { operation: 'feedback.list', input: {} },
    { operation: 'feedback.save', input: { registration, sequence: 1, edit: { fields } } },
    { operation: 'feedback.read', input: { id: ref.id } },
    { operation: 'feedback.list', input: {} },
    { operation: 'feedback.remove', input: { ref } }
  ])
})

it('lässt nach der Abmeldung weder Liste noch Lesen oder Löschen bis zum Tor gelangen', async () => {
  const { page, call, begin, answer, store } = setup()
  const { registration, ref } = await begin()
  const before = store.read()
  expect(await call(api.close, { registration }, page)).toBe(true)
  answer.mockClear()
  expect(await call(api.list, { registration }, page)).toEqual(closed)
  expect(await call(api.read, { registration, id: ref.id }, page)).toEqual(closed)
  expect(await call(api.remove, { registration, ref }, page)).toEqual(closed)
  expect(answer).not.toHaveBeenCalled()
  expect(store.read()).toEqual(before)
})

it.each(['list', 'read', 'remove'] as const)(
  'stoppt feedback.%s bei einer neuen Anmeldung noch vor der verzögerten Freigabe',
  async (operation) => {
    const { page, call, begin, handlers, store, answer, log } = setup()
    const { registration, ref } = await begin()
    const before = store.read()
    const stop = {
      list: () => delayScope(handlers['feedback.list']),
      read: () => delayScope(handlers['feedback.read']),
      remove: () => delayScope(handlers['feedback.remove'])
    }
    const ask = {
      list: () => call(api.list, { registration }, page),
      read: () => call(api.read, { registration, id: ref.id }, page),
      remove: () => call(api.remove, { registration, ref }, page)
    }
    const release = stop[operation]()
    const pending = ask[operation]()
    const [request] = answer.mock.calls.at(-1)!
    expect(request.operation).toBe(api[operation].channel)
    expect(request.signal?.aborted).toBe(false)
    const fresh = valueOf(await call(api.open, undefined, page))
    expect(fresh.registration).not.toBe(registration)
    const read = vi.spyOn(store, 'read')
    const change = vi.spyOn(store, 'change')
    release()
    await expect(pending).rejects.toMatchObject({ failure: { kind: 'unexpected', message: 'operation-failed' } })
    expect(request.signal?.aborted).toBe(true)
    expect(log).toHaveBeenCalledExactlyOnceWith(
      'Anfrage ' + request.operation,
      expect.objectContaining({ message: 'operation-failed' })
    )
    expect(read).not.toHaveBeenCalled()
    expect(change).not.toHaveBeenCalled()
    expect(store.read()).toEqual(before)
  }
)

it('hält die neue Anmeldung bei verspätetem Fehler der vorherigen offen', async () => {
  const { page, call, handlers, leave } = setup()
  const release = delayScope(handlers['feedback.list'])
  const pending = call(api.open, undefined, page)
  const { registration } = valueOf(await call(api.open, undefined, page))
  release()
  await expect(pending).rejects.toThrow('operation-failed')
  expect(leave.registration(page)).toBe(registration)
  expect(await call(api.list, { registration }, page)).toEqual({ value: [] })
})

it('verwirft eine verspätete Liste, ohne die neue Anmeldung zu schließen', async () => {
  const { page, call, answer, leave } = setup()
  const list = deferred<{ ok: true; value: [] }>()
  answer.mockReturnValueOnce(list.promise)
  const pending = call(api.open, undefined, page)
  expect(answer).toHaveBeenCalledOnce()
  const { registration } = valueOf(await call(api.open, undefined, page))
  list.resolve({ ok: true, value: [] })
  expect(await pending).toEqual(closed)
  expect(leave.registration(page)).toBe(registration)
  expect(await call(api.list, { registration }, page)).toEqual({ value: [] })
})

it('gibt den Schutz bei einem Speicherfehler ohne Wiederherstellung frei', async () => {
  const { page, call, answer, leave } = setup()
  answer.mockResolvedValueOnce({ reason: 'feedback-storage' })
  expect(await call(api.open, undefined, page)).toEqual({ reason: 'feedback-storage' })
  expect(leave.hasProtectedPage()).toBe(false)
})

it('räumt eine erfolglose Anmeldung auf und überspringt keine abgelehnte Eingabe', async () => {
  const { page, call, answer, leave, store } = setup()
  answer.mockResolvedValueOnce({ reason: 'operation-failed' })
  await expect(call(api.open, undefined, page)).rejects.toThrow('operation-failed')
  expect(leave.hasProtectedPage()).toBe(false)
  const { registration } = valueOf(await call(api.open, undefined, page))
  answer.mockResolvedValueOnce({ reason: 'operation-failed' })
  await expect(call(api.save, { registration, sequence: 1, edit: { fields } }, page)).rejects.toThrow(
    'operation-failed'
  )
  const edit = { ref: { after: 1 }, fields }
  expect(await call(api.save, { registration, sequence: 2, edit }, page)).toEqual({ reason: 'feedback-changed' })
  expect(store.read()).toEqual({ value: undefined })
})
