/** Ältere Entwürfe können unter der Kennung eines versandten Auftrags noch einen anderen Wortlaut enthalten. */
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { parse } from 'valibot'
import { afterEach, expect, it, vi } from 'vitest'
import NativeChat from '@src/renderer/src/components/sessions/NativeChat.vue'
import { entryPath } from '@src/shared/brands'
import { native } from '@src/shared/contract/native'
import { runId as runIdSchema } from '@src/shared/sessions/native-values'
import { mountWithApp, unmountLeftovers } from '@tests/unit/mount'
import { initial } from './native-chat-context-world'
import { expectFreshItem, heldStart, paused, props, started, task } from './native-chat-late-start-world'

afterEach(() => {
  unmountLeftovers()
  vi.useRealTimers()
})

function expectOffer(wrapper: VueWrapper, text: string) {
  expect(wrapper.findAll('.queue-recovery')).toHaveLength(1)
  const offer = wrapper.get('.queue-recovery')
  const wording = offer.get('.wording')
  expect(wording.isVisible()).toBe(true)
  expect(wording.text()).toBe(text)
  const keep = offer.get('button.keep')
  const discard = offer.get('button.discard')
  expect(keep.isVisible()).toBe(true)
  expect(discard.isVisible()).toBe(true)
  expect(keep.text()).toBe('Übernehmen')
  expect(discard.text()).toBe('Verwerfen')
  const hint = offer.text().replace(text, '').replace(keep.text(), '').replace(discard.text(), '')
  expect(hint.trim()).not.toBe('')
}

it('bewahrt B neben der neuen Eingabe und bietet es nach erneutem Öffnen weiterhin getrennt an', async () => {
  const accepted = started('x', 'A')
  const { wrapper, api, server, start } = await heldStart({ items: [task('B', 'x')] }, accepted)
  expect(wrapper.get('.user').text()).toContain('A')
  expect(wrapper.findAll('section.queue li')).toHaveLength(0)
  expectOffer(wrapper, 'B')
  await wrapper.get('form textarea').setValue('Weitere Eingabe')
  await vi.advanceTimersByTimeAsync(180)
  expect(server.saved).toMatchObject({ text: 'Weitere Eingabe', items: [task('B', 'x')] })
  wrapper.unmount()
  await flushPromises()

  const reopened = mountWithApp(NativeChat, { props, api }).wrapper
  await flushPromises()
  expect(reopened.get<HTMLTextAreaElement>('form textarea').element.value).toBe('Weitere Eingabe')
  expect(reopened.findAll('section.queue li')).toHaveLength(0)
  const { sessionId, runId } = accepted.snapshot
  api.emitFor('native.updated', sessionId, { kind: 'completed', sessionId, runId, sequence: 2 })
  await vi.advanceTimersByTimeAsync(180)
  expectOffer(reopened, 'B')
  expect(start).not.toHaveBeenCalled()
})

it('übernimmt B pausiert und sendet Bezüge und Zitat erst auf Klick mit der neu gesicherten Kennung', async () => {
  const row = {
    ...task('B', 'x'),
    quote: 'Aus der Antwort',
    references: [{ kind: 'lines' as const, entry: entryPath('a.ts'), from: 2, to: 5 }]
  }
  const accepted = started('x', 'A')
  const { wrapper, api, server, start } = await heldStart({ items: [row] }, accepted)
  await wrapper.get('.queue-recovery .keep').trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  expect(wrapper.find('.queue-recovery').exists()).toBe(false)
  paused(wrapper, ['B'])
  expect(server.saved.items).toEqual([{ ...row, id: expect.any(String) }])
  const commandId = server.saved.items[0]!.id
  expect(commandId).not.toBe('x')

  const { sessionId, runId } = accepted.snapshot
  api.emitFor('native.updated', sessionId, { kind: 'completed', sessionId, runId, sequence: 2 })
  await vi.advanceTimersByTimeAsync(180)
  expect(start).not.toHaveBeenCalled()
  paused(wrapper, ['B'])
  await wrapper.get('section.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      commandId,
      prompt: 'B',
      options: row.options,
      references: [...row.references, { kind: 'quote', text: row.quote }]
    })
  )
})

it('verwirft nur B und erhält die Eingabe und die übrige Warteschlange', async () => {
  const first = task('Vorher')
  const last = task('Danach')
  const items = [first, task('B', 'x'), last]
  const { wrapper, server, start } = await heldStart({ text: 'Eingabe', items }, started('x', 'A'))
  paused(wrapper, ['Vorher', 'Danach'])
  await wrapper.get('.queue-recovery .discard').trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  expect(wrapper.find('.queue-recovery').exists()).toBe(false)
  expect(server.saved).toMatchObject({ text: 'Eingabe', items: [first, last] })
  expect(wrapper.get<HTMLTextAreaElement>('form textarea').element.value).toBe('Eingabe')
  paused(wrapper, ['Vorher', 'Danach'])
  expect(start).not.toHaveBeenCalled()
})

it('bietet den gesendeten Wortlaut nicht erneut an und lässt denselben Text mit anderer Kennung stehen', async () => {
  const other = task('A', 'y')
  const { wrapper, start, server } = await heldStart({ items: [task('A', 'x'), other] }, started('x', 'A'))
  expect(wrapper.find('.queue-recovery').exists()).toBe(false)
  paused(wrapper, ['A'])
  await wrapper.get('form textarea').setValue('Neue Eingabe')
  await vi.advanceTimersByTimeAsync(180)
  expect(server.saved.items).toEqual([other])
  expect(start).not.toHaveBeenCalled()
})

it('lässt B bei ungeklärtem Ausgang von A bis zur Wahl außerhalb der Warteschlange', async () => {
  const state = { ...initial, history: [{ commandId: 'x', prompt: 'A', events: [] }] }
  const text = 'B mit einem längeren Wortlaut, dessen Ende sichtbar bleiben muss.'
  const { wrapper, start } = await heldStart({ items: [task(text, 'x')] }, state)
  expectOffer(wrapper, text)
  expect(wrapper.findAll('section.queue li')).toHaveLength(0)
  expect(start).not.toHaveBeenCalled()
})

it('hält bei 49 weiteren Aufträgen den letzten Speicherplatz für die offene Wahl frei', async () => {
  const others = Array.from({ length: 49 }, (_, index) => task(String(index)))
  const row = task('B', 'x')
  const { wrapper, server, start } = await heldStart({ items: [...others, row] }, started('x', 'A'))
  await wrapper.get('form textarea').setValue('Weiterer Auftrag')
  const add = wrapper.find('.enqueue')
  if (add.exists()) await add.trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  expect(server.saved.text).toBe('Weiterer Auftrag')
  expect(server.saved.items).toHaveLength(50)
  expect(server.saved.items).toEqual(expect.arrayContaining([...others, row]))
  paused(
    wrapper,
    others.map((item) => item.text)
  )
  expectOffer(wrapper, 'B')
  expect(start).not.toHaveBeenCalled()
})

it('bewahrt das bereits bekannte B, wenn erst die Entwurfswahl den Start von A zeigt', async () => {
  const items = [task('B', 'x')]
  const { wrapper, api, server, start, conflict } = await heldStart({ items })
  paused(wrapper, ['B'])
  await wrapper.get('form textarea').setValue('Lokal')
  server.state = started('x', 'A')
  await conflict({ text: 'Extern' })
  await wrapper.get('.queue .local').trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  expectOffer(wrapper, 'B')
  expect(wrapper.findAll('section.queue li')).toHaveLength(0)
  expect(server.saved).toMatchObject({ text: 'Lokal', items })

  await wrapper.get('form textarea').setValue('Weitergeschrieben')
  await vi.advanceTimersByTimeAsync(180)
  expectOffer(wrapper, 'B')
  expect(server.saved).toMatchObject({ text: 'Weitergeschrieben', items })
  wrapper.unmount()
  await flushPromises()
  const reopened = mountWithApp(NativeChat, { props, api }).wrapper
  await flushPromises()
  expectOffer(reopened, 'B')
  expect(reopened.findAll('section.queue li')).toHaveLength(0)
  expect(start).not.toHaveBeenCalled()
})

it('bietet nach dem Wiederöffnen im selben Fenster das inzwischen gespeicherte B erst zur Übernahme an', async () => {
  const { wrapper, pinia, api, server, start } = await heldStart({ items: [task('A', 'x')] })
  paused(wrapper, ['A'])
  wrapper.unmount()
  await flushPromises()
  server.state = started('x', 'A')
  server.saved = { ...server.saved, revision: 'r2', items: [task('B', 'x')] }
  const reopened = mountWithApp(NativeChat, { props, api, pinia }).wrapper
  await flushPromises()
  expectOffer(reopened, 'B')
  expect(reopened.findAll('section.queue li')).toHaveLength(0)
  await reopened.get('.queue-recovery .keep').trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  expect(reopened.find('.queue-recovery').exists()).toBe(false)
  paused(reopened, ['B'])
  expectFreshItem(server.saved, 'B', 'x')
  expect(start).not.toHaveBeenCalled()
})

it('sendet das übernommene B auch nach Neustart und Abschluss des Vorgängers erst auf eigenen Klick', async () => {
  const first = task('Vorher', 'v')
  const accepted = started('x', 'A')
  const { wrapper, api, server, start, reply } = await heldStart({ items: [first, task('B', 'x')] }, accepted)
  await wrapper.get('.queue-recovery .keep').trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  expect(server.saved.items).toEqual([first, task('B', expect.any(String))])
  const commandId = server.saved.items[1]!.id
  expect(commandId).not.toBe('x')
  wrapper.unmount()
  await flushPromises()
  const reopened = mountWithApp(NativeChat, { props, api }).wrapper
  await flushPromises()
  const { sessionId, config } = accepted.snapshot
  const completed = { kind: 'completed' as const, sessionId, runId: accepted.snapshot.runId, sequence: 2 }
  api.emitFor('native.updated', sessionId, completed)
  await vi.advanceTimersByTimeAsync(180)
  paused(reopened, ['Vorher', 'B'])
  expect(start).not.toHaveBeenCalled()

  const next = { runId: parse(runIdSchema, 'zweiter-lauf'), sequence: 3 }
  const prior = accepted.history[0]!
  const value = {
    snapshot: {
      ...accepted.snapshot,
      ...next,
      lastRun: { runId: completed.runId, config, result: { kind: 'completed' as const } }
    },
    history: [
      { ...prior, events: [...prior.events, completed] },
      { commandId: 'v', prompt: 'Vorher', events: [{ kind: 'started' as const, sessionId, config, ...next }] }
    ]
  }
  api.answer(native.start, (input) => (input.commandId === 'v' ? { value } : reply.promise))
  await reopened.get('section.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ commandId: 'v', prompt: 'Vorher' }))
  expect(reopened.findAll('.user').at(-1)?.text()).toContain('Vorher')
  api.emitFor('native.updated', sessionId, { kind: 'completed', sessionId, runId: next.runId, sequence: 4 })
  await vi.advanceTimersByTimeAsync(180)
  expect(start).toHaveBeenCalledOnce()
  paused(reopened, ['B'])
  await reopened.get('section.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenCalledTimes(2)
  expect(start).toHaveBeenLastCalledWith(expect.objectContaining({ commandId, prompt: 'B' }))
})

it.each(['stored', 'local'])(
  'zählt das anderswo übernommene B bei 50 Aufträgen und Wahl %s nur einmal',
  async (choice) => {
    const others = Array.from({ length: 49 }, (_, index) => task(String(index)))
    const items = [...others, task('B', 'x')]
    const { wrapper, api, server, start } = await heldStart({ items, text: 'Gespeichert' }, started('x', 'A'))
    expectOffer(wrapper, 'B')
    const other = mountWithApp(NativeChat, { props, api }).wrapper
    await flushPromises()
    await other.get('.queue-recovery .keep').trigger('click')
    await vi.advanceTimersByTimeAsync(180)
    const saved = server.saved.items
    expect(saved).toEqual([...others, task('B', expect.any(String))])
    expect(saved[49]!.id).not.toBe('x')
    other.unmount()
    await flushPromises()

    await wrapper.get('form textarea').setValue('Lokal')
    await vi.advanceTimersByTimeAsync(180)
    expect(wrapper.get<HTMLButtonElement>('.queue .stored').element.disabled).toBe(false)
    expect(wrapper.get<HTMLButtonElement>('.queue .local').element.disabled).toBe(false)
    await wrapper.get(`.queue .${choice}`).trigger('click')
    await vi.advanceTimersByTimeAsync(180)
    expect(wrapper.find('.queue .stored').exists()).toBe(false)
    expect(wrapper.find('.queue-recovery').exists()).toBe(false)
    paused(
      wrapper,
      saved.map((item) => item.text)
    )
    const text = choice === 'stored' ? 'Gespeichert' : 'Lokal'
    expect(wrapper.get<HTMLTextAreaElement>('form textarea').element.value).toBe(text)
    expect(server.saved.text).toBe(text)
    expect(server.saved.items).toEqual(saved)
    expect(start).not.toHaveBeenCalled()
  }
)

async function competingOffers() {
  const chat = await heldStart({ items: [task('B', 'x')] }, started('x', 'A'))
  const other = mountWithApp(NativeChat, { props, api: chat.api }).wrapper
  await flushPromises()
  expectOffer(chat.wrapper, 'B')
  expectOffer(other, 'B')
  return { ...chat, other }
}

async function chooseDraft(wrapper: VueWrapper, choice: string) {
  const button = wrapper.get<HTMLButtonElement>(`.queue .${choice}`)
  expect(button.element.disabled).toBe(false)
  await button.trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  expect(wrapper.find('.queue .stored').exists()).toBe(false)
}

it('behält nach dem Verwerfen von B nur die Eingabe aus dem anderen Fenster', async () => {
  const { wrapper, other, api, server, start } = await competingOffers()
  await other.get('form textarea').setValue('Extern')
  await vi.advanceTimersByTimeAsync(180)
  expect(server.saved).toMatchObject({ text: 'Extern', items: [task('B', 'x')] })
  await wrapper.get('.queue-recovery .discard').trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  expect(api.native.saveDraft).toHaveBeenNthCalledWith(
    2,
    expect.objectContaining({ previous: 'r1', draft: expect.objectContaining({ items: [] }) })
  )
  await chooseDraft(wrapper, 'stored')
  expect(wrapper.get<HTMLTextAreaElement>('form textarea').element.value).toBe('Extern')
  expect(wrapper.find('.queue-recovery').exists()).toBe(false)
  expect(server.saved.items).toEqual([])
  expect(server.saved.text).toBe('Extern')
  other.unmount()
  wrapper.unmount()
  await flushPromises()

  const reopened = mountWithApp(NativeChat, { props, api }).wrapper
  await flushPromises()
  await vi.advanceTimersByTimeAsync(180)
  expect(reopened.get<HTMLTextAreaElement>('form textarea').element.value).toBe('Extern')
  expect(reopened.find('.queue-recovery').exists()).toBe(false)
  expect(reopened.findAll('section.queue li')).toHaveLength(0)
  expect(server.saved.items).toEqual([])
  expect(start).not.toHaveBeenCalled()
})

it.each([
  { known: true, choice: 'stored', text: 'Extern' },
  { known: false, choice: 'local', text: 'Lokal' }
])(
  'bietet B nach der Entwurfswahl beim Wiederöffnen weiter getrennt an (A bekannt $known, Wahl $choice)',
  async ({ known, choice, text }) => {
    const { wrapper, pinia, api, server, start } = await heldStart({
      text: 'Lokal',
      items: known ? [task('A', 'x')] : []
    })
    wrapper.unmount()
    await flushPromises()
    server.state = known ? started('x', 'A') : { ...initial, history: [{ commandId: 'x', prompt: 'A', events: [] }] }
    const items = [task('B', 'x')]
    server.saved = { ...server.saved, revision: 'r2', text: 'Extern', items }
    const reopened = mountWithApp(NativeChat, { props, api, pinia }).wrapper
    await flushPromises()
    await chooseDraft(reopened, choice)
    expect(reopened.get<HTMLTextAreaElement>('form textarea').element.value).toBe(text)
    expectOffer(reopened, 'B')
    expect(reopened.findAll('section.queue li')).toHaveLength(0)
    expect(server.saved).toMatchObject({ text, items })
    await reopened.get('form textarea').setValue('Weitere Eingabe')
    await vi.advanceTimersByTimeAsync(180)
    expectOffer(reopened, 'B')
    expect(server.saved).toMatchObject({ text: 'Weitere Eingabe', items })
    reopened.unmount()
    await flushPromises()

    const fresh = mountWithApp(NativeChat, { props, api }).wrapper
    await flushPromises()
    expect(fresh.get<HTMLTextAreaElement>('form textarea').element.value).toBe('Weitere Eingabe')
    expectOffer(fresh, 'B')
    expect(fresh.findAll('section.queue li')).toHaveLength(0)
    expect(start).not.toHaveBeenCalled()
  }
)

it.each(['stored', 'local'])(
  'führt die Übernahme von B aus beiden Fenstern bei Wahl %s nur einmal weiter',
  async (choice) => {
    const { wrapper, other, server, start } = await competingOffers()
    await other.get('form textarea').setValue('Extern')
    await other.get('.queue-recovery .keep').trigger('click')
    await vi.advanceTimersByTimeAsync(180)
    expectFreshItem(server.saved, 'B', 'x')
    await wrapper.get('form textarea').setValue('Lokal')
    await wrapper.get('.queue-recovery .keep').trigger('click')
    await vi.advanceTimersByTimeAsync(180)
    await chooseDraft(wrapper, choice)
    expect(server.saved.text).toBe(choice === 'stored' ? 'Extern' : 'Lokal')
    expectFreshItem(server.saved, 'B', 'x')
    expect(wrapper.find('.queue-recovery').exists()).toBe(false)
    paused(wrapper, ['B'])
    expect(start).not.toHaveBeenCalled()
  }
)

it('verlangt eine Klärung, wenn das andere Fenster das hier übernommene B verworfen hat', async () => {
  const { wrapper, other, server, start } = await competingOffers()
  await other.get('.queue-recovery .discard').trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  expect(server.saved.items).toEqual([])
  await wrapper.get('.queue-recovery .keep').trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  const problem = wrapper.get('.queue [role="alert"]')
  expect(problem.isVisible()).toBe(true)
  expect(problem.text()).toContain('„B“ wurde anderswo entfernt')
  expect(wrapper.get<HTMLButtonElement>('.queue .stored').element.disabled).toBe(true)
  expect(wrapper.get<HTMLButtonElement>('.queue .local').element.disabled).toBe(true)
  paused(wrapper, ['B'])
  expect(server.saved.items).toEqual([])

  await wrapper.get('section.queue .remove').trigger('click')
  await chooseDraft(wrapper, 'stored')
  expect(wrapper.find('.queue-recovery').exists()).toBe(false)
  expect(wrapper.findAll('section.queue li')).toHaveLength(0)
  expect(server.saved.items).toEqual([])
  expect(start).not.toHaveBeenCalled()
})

it.each([
  { choice: 'local', text: 'Lokal' },
  { choice: 'stored', text: 'Extern' }
])('bewahrt das erst beim Speicherkonflikt geladene B neben der Wahl $choice', async ({ choice, text }) => {
  const { wrapper, server, start, conflict } = await heldStart({ items: [] })
  await wrapper.get('form textarea').setValue('Lokal')
  server.state = { ...initial, history: [{ commandId: 'x', prompt: 'A', events: [] }] }
  const items = [task('B', 'x')]
  await conflict({ text: 'Extern', items })
  await chooseDraft(wrapper, choice)

  expect(wrapper.get<HTMLTextAreaElement>('form textarea').element.value).toBe(text)
  expect(server.saved).toMatchObject({ text, items })
  expect(wrapper.findAll('section.queue li')).toHaveLength(0)
  expect(start).not.toHaveBeenCalled()
  expectOffer(wrapper, 'B')
  const wording = wrapper.get<HTMLElement>('.queue-recovery .wording').element
  expect(getComputedStyle(wording).userSelect).not.toBe('none')
  const range = document.createRange()
  range.selectNodeContents(wording)
  expect(range.toString()).toBe('B')
})
