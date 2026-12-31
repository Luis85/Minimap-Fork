/** Eine Verweisablehnung in einem Fenster darf aus dem anderen nicht von selbst hinausgehen. */
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import NativeChat from '@src/renderer/src/components/sessions/NativeChat.vue'
import { manualStart } from '@src/renderer/src/sessions/native-queue-edits'
import { useWorkContextSessionsStore } from '@src/renderer/src/stores/work-context-sessions'
import { entryPath } from '@src/shared/brands'
import { native } from '@src/shared/contract/native'
import { mountWithApp, unmountLeftovers } from '@tests/unit/mount'
import { attached, goal, id, layouts, link, rights, summary } from './native-chat-context-world'
import { heldStart, paused, props, started, task } from './native-chat-late-start-world'

afterEach(() => {
  unmountLeftovers()
  vi.useRealTimers()
})

const short = task('Lies das Projektziel', 'one')
const long = {
  ...task('Prüfe alle Notizen', 'two'),
  quote: 'Hallo',
  references: Array.from({ length: 49 }, (_, i) => ({ kind: 'file' as const, entry: entryPath(`Notiz-${i}.txt`) }))
}
const refusal = { reason: 'invalid', referenceCount: 51 } as const

async function pendingLong(first: 'short' | 'long') {
  const items = first === 'short' ? [short, long] : [long, short]
  const chat = await heldStart({ items })
  const { wrapper, pinia, api, start } = chat
  const other = mountWithApp(NativeChat, { props, api })
  api.workContexts.sessions.mockResolvedValue({ value: { links: [link], uses: [] } })
  api.workContexts.read.mockResolvedValue({ value: { ...summary, entries: [goal], conflicts: [] } })
  api.workContexts.structure.mockResolvedValue({ value: layouts })
  api.workContexts.access.mockResolvedValue({ value: { sections: rights, grants: [] } })
  for (const store of [pinia, other.pinia]) await useWorkContextSessionsStore(store).load()
  await flushPromises()
  paused(
    other.wrapper,
    items.map((row) => row.text)
  )

  if (first === 'short') await wrapper.get('section.queue .down').trigger('click')
  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      commandId: long.id,
      prompt: long.text,
      references: [...long.references, { kind: 'quote', text: long.quote }],
      workContext: { id, ...attached }
    })
  )
  return { ...chat, other: other.wrapper }
}

async function refusedAheadOfShort() {
  const chat = await pendingLong('short')
  const { reply, server, wrapper } = chat
  reply.resolve(refusal)
  await vi.advanceTimersByTimeAsync(180)
  const saved = { ...long, id: server.saved.items[0]!.id }
  expect(manualStart(saved.id)).toBe(true)
  expect(server.saved.items).toEqual([saved, short])
  wrapper.unmount()
  return { ...chat, saved }
}

async function completeShort({ api, server, start }: Awaited<ReturnType<typeof heldStart>>, view: VueWrapper) {
  const accepted = started(short.id, short.text)
  const { sessionId, runId } = accepted.snapshot
  api.answer(native.start, () => ({ value: accepted }))
  api.workContexts.sessions.mockResolvedValue({
    value: {
      links: [{ ...link, attached: undefined }],
      uses: [
        { session: sessionId, contextId: id, revision: attached.revision, commandId: short.id, at: 2, outcome: 'sent' }
      ]
    }
  })
  await view.get('.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenNthCalledWith(
    2,
    expect.objectContaining({ commandId: short.id, workContext: { id, ...attached } })
  )
  server.state = accepted
  api.answer(native.start, () => ({ reason: 'busy' }))
  // Der erste Auftrag ist fertig, bevor die 180 ms für die Sicherung abgelaufen sind.
  api.emitFor('native.updated', sessionId, { kind: 'completed', sessionId, runId, sequence: 2 })
  await vi.advanceTimersByTimeAsync(180)
  expect(start).toHaveBeenCalledTimes(2)
}

it('gleicht eine ältere Warteschlange vor dem automatischen Start mit dem anderen Fenster ab', async () => {
  const chat = await refusedAheadOfShort()
  const { other, server, saved } = chat
  await completeShort(chat, other)
  expect(server.saved.items[0]).toEqual(saved)
  expect(other.get('.queue .stored').text()).toBe('Gespeicherten Entwurf')
})

it.each(['offen', 'geschlossen'])(
  'hält den abgelehnten Auftrag auch neben dem fremden Entwurf an (erstes Fenster %s)',
  async (state) => {
    const chat = await pendingLong('long')
    const { other, wrapper, server, reply } = chat
    await other.get('section.queue .down').trigger('click')
    const field = other.get<HTMLTextAreaElement>('form textarea')
    expect(field.element.value).toBe('')
    await field.setValue('Entwurf B')
    await vi.advanceTimersByTimeAsync(180)
    expect(server.saved.text).toBe('Entwurf B')
    expect(server.saved.items).toEqual([short, long])

    if (state === 'geschlossen') wrapper.unmount()
    reply.resolve(refusal)
    await vi.advanceTimersByTimeAsync(180)
    expect(server.saved.text).toBe('Entwurf B')
    // Eine offene Entwurfswahl im ersten Fenster bleibt unbeantwortet.
    await completeShort(chat, other)
    expect(field.element.value).toBe('Entwurf B')
    expect(server.saved.text).toBe('Entwurf B')
    const waiting = server.saved.items.filter((row) => row.text === long.text)
    expect(waiting).toEqual([{ ...long, id: expect.any(String) }])
    expect(manualStart(waiting[0]!.id)).toBe(true)
  }
)

it.each(['stored', 'local'])(
  'wartet nach der Bearbeitung im älteren Fenster auch bei Kaltstart auf den eigenen Klick (Wahl %s)',
  async (choice) => {
    const chat = await refusedAheadOfShort()
    const { other, api, server, saved, start } = chat
    const text = 'Vergleiche alle Notizen'
    await other.get('section.queue li:last-child .edit').trigger('click')
    await other.get('section.queue textarea').setValue(text)
    await other.get('section.queue .apply').trigger('click')
    await vi.advanceTimersByTimeAsync(180)
    expect(server.saved.items).toEqual([saved, short])
    await other.get(`.queue .${choice}`).trigger('click')
    await vi.advanceTimersByTimeAsync(180)
    expect(other.find('.queue .stored').exists()).toBe(false)
    if (choice === 'stored') await other.get('section.queue .down').trigger('click')
    await vi.advanceTimersByTimeAsync(180)
    const edited = { ...long, text, id: server.saved.items[1]!.id }
    expect(server.saved.items).toEqual([short, edited])
    other.unmount()

    const reopened = mountWithApp(NativeChat, { props, api })
    await useWorkContextSessionsStore(reopened.pinia).load()
    await flushPromises()
    paused(reopened.wrapper, [short.text, text])
    expect(start).toHaveBeenCalledOnce()
    await completeShort(chat, reopened.wrapper)
    paused(reopened.wrapper, [text])
    expect(server.saved.items).toEqual([edited])
    expect(manualStart(edited.id)).toBe(true)
  }
)
