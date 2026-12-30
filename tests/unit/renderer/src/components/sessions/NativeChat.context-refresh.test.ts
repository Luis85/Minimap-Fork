import { flushPromises } from '@vue/test-utils'
import { parse } from 'valibot'
import { expect, it, vi } from 'vitest'
import { deferred } from '@tests/support/deferred'
import { nativeEvent } from '@src/shared/sessions/native-session'
import type { AccessState } from '@src/shared/work-contexts/access'
import { attached, id, initial, link, open, other, rights, running, sessionId } from './native-chat-context-world'

it('sendet den automatischen Folgeauftrag nach der Vorschau genau einmal zum beobachteten Abschluss', async () => {
  const { wrapper, start, store, api } = await open([link], false, running)
  await wrapper.get('form textarea').setValue('Danach')
  await wrapper.get('.enqueue').trigger('click')
  const access = deferred<{ value: AccessState }>()
  api.workContexts.access.mockReturnValueOnce(access.promise)
  const refresh = store.load()
  await flushPromises()
  const after = { runId: 'run', sequence: 2 }
  const completed = parse(nativeEvent, { sessionId, ...after, kind: 'completed' })
  api.emitFor('native.updated', sessionId, completed)
  api.emitFor('native.updated', sessionId, completed)
  await flushPromises()
  expect(start).not.toHaveBeenCalled()
  access.resolve({ value: { sections: rights, grants: [] } })
  await refresh
  await flushPromises()
  expect(start).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ sessionId, after, prompt: 'Danach', workContext: { id, ...attached } })
  )
  expect(wrapper.find('section.queue').exists()).toBe(false)
})

it('pausiert einen automatischen Folgeauftrag auch nach ausbleibender Konfliktantwort', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  const pending = deferred<void>()
  try {
    const { wrapper, start, api } = await open([link], false, running)
    api.native.saveDraft.mockResolvedValueOnce({ reason: 'busy' })
    api.native.snapshot.mockImplementationOnce(async () => {
      await pending.promise
      return { value: running }
    })
    await wrapper.get('form textarea').setValue('Danach')
    await wrapper.get('.enqueue').trigger('click')
    expect(wrapper.find('.queue .pause').exists()).toBe(true)
    await vi.advanceTimersByTimeAsync(180)
    expect(api.native.snapshot).toHaveBeenCalledTimes(2)
    await vi.advanceTimersByTimeAsync(10_000)
    const completed = parse(nativeEvent, { sessionId, runId: 'run', sequence: 2, kind: 'completed' })
    api.emitFor('native.updated', sessionId, completed)
    await flushPromises()
    expect(start).not.toHaveBeenCalled()
    expect(wrapper.get('section.queue li').text()).toContain('Danach')
    pending.resolve()
    await flushPromises()
    expect(start).not.toHaveBeenCalled()
    await wrapper.get('section.queue .next').trigger('click')
    await flushPromises()
    expect(start).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ sessionId, prompt: 'Danach' }))
  } finally {
    pending.resolve()
    vi.useRealTimers()
  }
})

async function sendDuringRefresh(queued: boolean) {
  const { wrapper, start, store, api } = await open([link], queued)
  const access = deferred<{ value: AccessState }>()
  api.workContexts.access.mockReturnValueOnce(access.promise)
  const refresh = store.load()
  await flushPromises()
  expect(store.attachedFor(sessionId)).toEqual({ id, ...attached })
  if (!queued) await wrapper.get('textarea').setValue('Los')
  const button = wrapper.get<HTMLButtonElement>(queued ? '.queue .next' : '.send')
  expect(button.element.disabled).toBe(false)
  button.element.click()
  await flushPromises()
  expect(start).not.toHaveBeenCalled()
  expect(wrapper.find('section.queue [role="alert"]').exists()).toBe(false)
  return {
    wrapper,
    api,
    start,
    store,
    async finish(grants: AccessState['grants'] = []) {
      access.resolve({ value: { sections: rights, grants } })
      await refresh
      await flushPromises()
    }
  }
}

it.each([false, true])(
  'sendet nach unveränderter Vorschau einmal mit dem bestätigten Anhang (Warteschlange %s)',
  async (queued) => {
    const { wrapper, start, finish } = await sendDuringRefresh(queued)
    await finish()
    expect(start).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        sessionId,
        prompt: queued ? 'Folgeauftrag' : 'Los',
        workContext: { id, ...attached },
        ...(queued && { commandId: 'one' })
      })
    )
    expect(wrapper.find('section.queue').exists()).toBe(false)
    expect(wrapper.get('textarea').element.value).toBe('')
  }
)

it('behält den Folgeauftrag bei einem Widerruf während des Nachlesens in der Warteschlange', async () => {
  const { wrapper, start, store, finish } = await sendDuringRefresh(true)
  await finish([
    {
      id: other,
      scope: 'session',
      use: 'target',
      session: sessionId,
      instance: 'fake',
      agent: 'fake',
      account: 'local',
      created: 1,
      revoked: 2
    }
  ])
  expect(store.composer(sessionId)).toMatchObject({ relation: { kind: 'revoked' } })
  expect(wrapper.get('.native-work-context [role="status"]').text()).toContain('Zugriff widerrufen')
  expect(start).not.toHaveBeenCalled()
  expect(wrapper.get('section.queue li').text()).toContain('Folgeauftrag')
})

it.each([false, true])(
  'sendet beim Nachlesen nicht über einen neu entstandenen Entwurfskonflikt hinweg (bereits entschieden %s)',
  async (decided) => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    try {
      const { api, wrapper, start, finish } = await sendDuringRefresh(false)
      api.native.saveDraft.mockResolvedValueOnce({ reason: 'busy' })
      api.native.snapshot.mockResolvedValue({
        value: { ...initial, draft: { revision: 'extern', text: 'Fremd', quote: '', items: [], references: [] } }
      })
      await vi.advanceTimersByTimeAsync(180)
      expect(wrapper.find('.queue .stored').exists()).toBe(true)
      if (decided) await wrapper.get('.queue .stored').trigger('click')
      await finish()
      expect(start).not.toHaveBeenCalled()
      if (!decided) {
        expect(wrapper.get('textarea').element.value).toBe('Los')
        await wrapper.get('.queue .stored').trigger('click')
      }
      expect(wrapper.get('textarea').element.value).toBe('Fremd')
    } finally {
      vi.useRealTimers()
    }
  }
)

it('der gemeldete Revisionskonflikt entwertet den Klick schon vor dem Lesen des fremden Entwurfs', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  const pending = deferred<void>()
  try {
    const { api, wrapper, start, finish } = await sendDuringRefresh(false)
    api.native.saveDraft.mockResolvedValueOnce({ reason: 'busy' })
    api.native.snapshot.mockImplementationOnce(async () => {
      await pending.promise
      return {
        value: { ...initial, draft: { revision: 'extern', text: 'Fremd', quote: '', items: [], references: [] } }
      }
    })
    await vi.advanceTimersByTimeAsync(180)
    expect(api.native.snapshot).toHaveBeenCalledTimes(2)
    expect(wrapper.find('.queue .stored').exists()).toBe(false)
    await finish()
    expect(start).not.toHaveBeenCalled()
    expect(wrapper.get('textarea').element.value).toBe('Los')
    pending.resolve()
    await flushPromises()
    await wrapper.get('.queue .stored').trigger('click')
    expect(wrapper.get('textarea').element.value).toBe('Fremd')
    expect(start).not.toHaveBeenCalled()
  } finally {
    pending.resolve()
    vi.useRealTimers()
  }
})

it.each([9_999, 10_000])('prüft eine Konfliktantwort nach %i ms auch vor dem Zeitgeber', async (elapsed) => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  const pending = deferred<void>()
  const clock = vi.spyOn(performance, 'now').mockReturnValue(200)
  try {
    const { api, wrapper, start, finish } = await sendDuringRefresh(false)
    api.native.saveDraft.mockResolvedValueOnce({ reason: 'busy' })
    api.native.snapshot.mockImplementationOnce(async () => {
      await pending.promise
      return {
        value: { ...initial, draft: { revision: 'extern', text: 'Fremd', quote: '', items: [], references: [] } }
      }
    })
    await vi.advanceTimersByTimeAsync(180)
    expect(api.native.snapshot).toHaveBeenCalledTimes(2)
    await finish()
    clock.mockReturnValue(200 + elapsed)
    pending.resolve()
    await flushPromises()
    expect(wrapper.find('.queue .stored').exists()).toBe(elapsed < 10_000)
    expect(wrapper.get<HTMLButtonElement>('.send').element.disabled).toBe(elapsed < 10_000)
    expect(wrapper.get('textarea').element.value).toBe('Los')
    expect(start).not.toHaveBeenCalled()
  } finally {
    pending.resolve()
    clock.mockRestore()
    vi.useRealTimers()
  }
})

it.each([
  { phase: 'während des zweiten Konfliktlesens', conflictingAgain: true },
  { phase: 'nach dem erneuten Speichern', conflictingAgain: false }
])('verwirft eine verspätete Konfliktantwort $phase', async ({ conflictingAgain }) => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  const older = deferred<void>()
  const newer = deferred<void>()
  const stored = { revision: 'extern', text: 'Fremd', quote: '', items: [], references: [] }
  try {
    const { api, wrapper, start, finish } = await sendDuringRefresh(false)
    api.native.saveDraft.mockResolvedValueOnce({ reason: 'busy' })
    api.native.snapshot.mockImplementationOnce(async () => {
      await older.promise
      return { value: { ...initial, draft: stored } }
    })
    await vi.advanceTimersByTimeAsync(180)
    expect(api.native.saveDraft).toHaveBeenCalledTimes(1)
    expect(api.native.snapshot).toHaveBeenCalledTimes(2)
    await finish()
    expect(start).not.toHaveBeenCalled()
    expect(wrapper.get<HTMLButtonElement>('.send').element.disabled).toBe(true)

    await vi.advanceTimersByTimeAsync(9_999)
    const send = wrapper.get<HTMLButtonElement>('.send')
    expect(send.element.disabled).toBe(true)
    send.element.click()
    await vi.advanceTimersByTimeAsync(1)
    expect(wrapper.get<HTMLButtonElement>('.send').element.disabled).toBe(false)
    expect(wrapper.get('textarea').element.value).toBe('Los')
    expect(wrapper.get('.queue [role="status"]').text()).toContain('Entwurf nicht lokal gespeichert')
    expect(wrapper.find('.queue .stored').exists()).toBe(false)

    await vi.advanceTimersByTimeAsync(180)
    expect(start).not.toHaveBeenCalled()
    expect(api.native.saveDraft).toHaveBeenCalledTimes(1)
    expect(api.native.snapshot).toHaveBeenCalledTimes(2)
    api.native.saveDraft.mockResolvedValueOnce(conflictingAgain ? { reason: 'busy' } : { value: true })
    api.native.snapshot.mockImplementationOnce(async () => {
      await newer.promise
      return { value: { ...initial, draft: { ...stored, revision: 'neu', text: 'Neuer Entwurf' } } }
    })
    const retry = wrapper.get<HTMLButtonElement>('.retry-draft')
    expect(retry.element.disabled).toBe(false)
    retry.element.click()
    await flushPromises()
    expect(api.native.saveDraft).toHaveBeenCalledTimes(2)
    expect(api.native.snapshot).toHaveBeenCalledTimes(conflictingAgain ? 3 : 2)
    older.resolve()
    await flushPromises()
    expect(wrapper.find('.queue .stored').exists()).toBe(false)
    expect(wrapper.get('textarea').element.value).toBe('Los')
    expect(api.native.saveDraft).toHaveBeenCalledTimes(2)
    expect(start).not.toHaveBeenCalled()

    if (conflictingAgain) {
      expect(wrapper.get<HTMLButtonElement>('.send').element.disabled).toBe(true)
      newer.resolve()
      await flushPromises()
      wrapper.get<HTMLButtonElement>('.queue .stored').element.click()
      await flushPromises()
      expect(wrapper.get('textarea').element.value).toBe('Neuer Entwurf')
      expect(start).not.toHaveBeenCalled()
    } else {
      expect(wrapper.find('.retry-draft').exists()).toBe(false)
      wrapper.get<HTMLButtonElement>('.send').element.click()
      await flushPromises()
      expect(start).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ sessionId, prompt: 'Los' }))
    }
  } finally {
    older.resolve()
    newer.resolve()
    vi.useRealTimers()
  }
})

it('wartet beim Sendeklick höchstens zehn Sekunden und sendet nach der Frist nichts nach', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  try {
    const { wrapper, start, finish } = await sendDuringRefresh(false)
    await vi.advanceTimersByTimeAsync(9_999)
    expect(wrapper.find('[role="alert"].notice').exists()).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    expect(wrapper.get('[role="alert"].notice').text()).toContain('Prüfe den Kontext und sende erneut.')
    await finish()
    expect(start).not.toHaveBeenCalled()
    expect(wrapper.get('textarea').element.value).toBe('Los')
  } finally {
    vi.useRealTimers()
  }
})
