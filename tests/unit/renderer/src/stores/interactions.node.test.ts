// Ticket 04: Der Store der Custom-Fragen folgt interactions.changed, gibt jeder Aktion genau eine eventId
// und lässt einen gescheiterten Abruf ohne Folgen.
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { useInteractionsStore } from '@src/renderer/src/stores/interactions'
import { interactions } from '@src/shared/contract/interactions'
import type { FrameItem } from '@src/shared/interactions/frame'
import { fakeApi } from '../../../api-module'
import type { FakeApi } from '../../../fake-api'
import { sid } from '@tests/fakes/session-id'

const item: FrameItem = {
  interactionId: 'i1',
  version: 1,
  sessionId: sid('s1'),
  state: 'pending',
  draft: 'top',
  question: {
    id: 'layout',
    options: [
      { id: 'side', label: 'Seitenleiste' },
      { id: 'top', label: 'Kopfleiste' }
    ]
  }
}

let api: FakeApi
beforeEach(() => {
  api = fakeApi()
  setActivePinia(createPinia())
})

const flush = () => new Promise((done) => setTimeout(done, 0))

describe('Store der Custom-Fragen', () => {
  it('liest beim ersten Folgen und bei jedem interactions.changed neu, bis der letzte loslässt', async () => {
    let answers = [item]
    api.answer(interactions.items, () => answers)
    const store = useInteractionsStore()
    const stopFirst = store.follow()
    const stopSecond = store.follow()
    await flush()
    expect(store.items).toEqual([item])
    expect(store.open).toBe(1)
    answers = []
    api.emit('interactions.changed', { environmentPath: '/projekt/.worktrees/a' })
    await flush()
    expect(store.items).toEqual([])
    stopFirst()
    stopSecond()
    api.emit('interactions.changed', { environmentPath: '/projekt' })
    await flush()
    expect(api.interactions.items).toHaveBeenCalledTimes(2)
  })

  it('behält den letzten Stand, wenn der Abruf scheitert', async () => {
    api.answer(interactions.items, () => Promise.reject(new Error('weg')))
    const store = useInteractionsStore()
    store.items = [item]
    store.follow()
    await flush()
    expect(store.items).toEqual([item])
  })

  it('nimmt für den nächsten Versuch derselben Aktion dieselbe eventId, nach Erfolg eine neue', async () => {
    let fail = true
    api.answer(interactions.send, () => (fail ? { reason: 'unavailable' } : { ...item, state: 'answered' }))
    const store = useInteractionsStore()
    expect(await store.act(item, 'send')).toBe(false)
    expect(store.problems).toEqual({ i1: 'unavailable' })
    fail = false
    expect(await store.act(item, 'send')).toBe(true)
    expect(store.problems).toEqual({})
    await store.act(item, 'decline')
    const ids = api.interactions.send.mock.calls.map(([input]) => input.eventId)
    expect(ids[0]).toBe(ids[1])
    expect(ids[2]).not.toBe(ids[1])
  })

  it('nimmt für eine geänderte eigene Antwort eine neue eventId', async () => {
    api.answer(interactions.send, () => ({ reason: 'unavailable' }))
    const store = useInteractionsStore()
    await store.act(item, 'own', 'Beides')
    await store.act(item, 'own', 'Keins')
    await store.act(item, 'own', 'Keins')
    const ids = api.interactions.send.mock.calls.map(([input]) => input.eventId)
    expect(ids[1]).not.toBe(ids[0])
    expect(ids[2]).toBe(ids[1])
  })

  it('sendet die gezeigte Auswahl mit; eine andere Auswahl bekommt eine neue eventId', async () => {
    api.answer(interactions.send, () => ({ reason: 'unavailable' }))
    const store = useInteractionsStore()
    await store.act(item, 'send')
    await store.act({ ...item, draft: 'side' }, 'send')
    const calls = api.interactions.send.mock.calls.map(([input]) => input)
    expect(calls.map((input) => input.optionId)).toEqual(['top', 'side'])
    expect(calls[1]?.eventId).not.toBe(calls[0]?.eventId)
  })

  it('liest nach „conflict“ neu, damit der Rahmen die aktuelle Auswahl zeigt', async () => {
    api.answer(interactions.send, () => ({ reason: 'conflict', path: '/optionId' }))
    api.answer(interactions.items, () => [{ ...item, draft: 'side' }])
    const store = useInteractionsStore()
    store.items = [item]
    expect(await store.act(item, 'send')).toBe(false)
    await flush()
    expect(store.problems).toEqual({ i1: 'conflict' })
    expect(store.items[0]?.draft).toBe('side')
  })

  it('bestätigt die vorgeschlagene Folgeaktion einmal, mit derselben eventId im nächsten Versuch', async () => {
    let fail = true
    const proposed: FrameItem = { ...item, proposal: { action: 'merge', data: { branch: 'main' } } }
    api.answer(interactions.confirmRequest, () => (fail ? { reason: 'unavailable' } : { ...item }))
    const store = useInteractionsStore()
    store.items = [proposed]
    expect(await store.confirm(proposed)).toBe(false)
    fail = false
    expect(await store.confirm(proposed)).toBe(true)
    const calls = api.interactions.confirmRequest.mock.calls.map(([input]) => input)
    expect(calls[0]).toMatchObject({ interactionId: 'i1', version: 1, action: 'merge', data: { branch: 'main' } })
    expect(calls[1]?.eventId).toBe(calls[0]?.eventId)
    expect(store.items[0]?.proposal).toBeUndefined()
  })

  it('bestätigt andere Daten unter derselben Aktion mit einer neuen eventId', async () => {
    api.answer(interactions.confirmRequest, () => ({ reason: 'unavailable' }))
    const store = useInteractionsStore()
    await store.confirm({ ...item, proposal: { action: 'merge', data: { branch: 'main' } } })
    await store.confirm({ ...item, proposal: { action: 'merge', data: { branch: 'dev' } } })
    const calls = api.interactions.confirmRequest.mock.calls.map(([input]) => input)
    expect(calls.map((call) => call?.data)).toEqual([{ branch: 'main' }, { branch: 'dev' }])
    expect(calls[1]?.eventId).not.toBe(calls[0]?.eventId)
  })

  it('liest nach „abgelaufen“ neu, damit die Frage ihren Zustand zeigt', async () => {
    api.answer(interactions.send, () => ({ reason: 'expired' }))
    api.answer(interactions.items, () => [{ ...item, state: 'expired' }])
    const store = useInteractionsStore()
    store.items = [item]
    expect(await store.act(item, 'send')).toBe(false)
    await flush()
    expect(store.problems).toEqual({ i1: 'expired' })
    expect(store.items[0]?.state).toBe('expired')
  })

  it('vergisst den Grund einer Frage auf Wunsch', async () => {
    api.answer(interactions.send, () => ({ reason: 'unauthorized' }))
    const store = useInteractionsStore()
    await store.act(item, 'send')
    expect(store.problems).toEqual({ i1: 'unauthorized' })
    store.forget('i1')
    expect(store.problems).toEqual({})
  })
})
