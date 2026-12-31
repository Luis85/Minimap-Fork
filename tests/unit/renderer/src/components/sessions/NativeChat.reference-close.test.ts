/** Seitenverlust nach der Verweisablehnung, während die Kontextliste noch aussteht (native-agent-sessions/127). */
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import NativeChat from '@src/renderer/src/components/sessions/NativeChat.vue'
import { useWorkContextSessionsStore } from '@src/renderer/src/stores/work-context-sessions'
import { entryPath } from '@src/shared/brands'
import { native } from '@src/shared/contract/native'
import { workContexts } from '@src/shared/contract/work-contexts'
import type { SavedDraft } from '@src/shared/sessions/native-draft'
import { deferred } from '@tests/support/deferred'
import { mountWithApp, unmountLeftovers } from '@tests/unit/mount'
import { attached, goal, id, layouts, link, rights, summary } from './native-chat-context-world'
import { heldStart, paused, props, started, task } from './native-chat-late-start-world'

afterEach(() => {
  unmountLeftovers()
  vi.useRealTimers()
})

const { sessionId } = props
const workContext = { id, ...attached }
const text = 'Später auch die Quellen prüfen'
const quote = { kind: 'quote', text: 'Die Notizen sind bereit.' }
const files = Array.from({ length: 49 }, (_, n) => ({ kind: 'file' as const, entry: entryPath(`Notiz-${n}.txt`) }))
const notes = { ...task('Vergleiche die Notizen', 'a'), quote: quote.text, references: files }
const short = task('Lies das Projektziel', 'b')

async function openQueue(items: SavedDraft['items']) {
  const chat = await heldStart({ items, text })
  const contexts = chat.api.workContexts
  contexts.sessions.mockResolvedValue({ value: { links: [link], uses: [] } })
  contexts.read.mockResolvedValue({ value: { ...summary, entries: [goal], conflicts: [] } })
  contexts.structure.mockResolvedValue({ value: layouts })
  contexts.access.mockResolvedValue({ value: { sections: rights, grants: [] } })
  await useWorkContextSessionsStore(chat.pinia).load()
  await flushPromises()
  paused(
    chat.wrapper,
    items.map((item) => item.text)
  )
  expect(chat.start).not.toHaveBeenCalled()
  return chat
}

type Chat = Awaited<ReturnType<typeof heldStart>>

async function completeShort(
  { wrapper, pinia, api, server, start }: Chat,
  context: typeof workContext | null = workContext
) {
  const accepted = started(short.id, short.text)
  const { runId, sequence } = accepted.snapshot
  api.answer(native.start, () => {
    server.state = accepted
    if (context) {
      const use = { session: sessionId, contextId: id, revision: attached.revision, commandId: short.id, at: 2 }
      api.workContexts.sessions.mockResolvedValue({
        value: { links: [{ ...link, attached: undefined }], uses: [{ ...use, outcome: 'sent' }] }
      })
    }
    return { value: accepted }
  })
  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenLastCalledWith({
    sessionId,
    commandId: short.id,
    prompt: short.text,
    options: short.options,
    references: [],
    ...(context && { workContext: context })
  })
  expect(useWorkContextSessionsStore(pinia).attachedFor(sessionId)).toBeUndefined()
  api.answer(native.start, () => ({ reason: 'busy' }))
  const after = { runId, sequence: sequence + 1 }
  api.emitFor('native.updated', sessionId, { kind: 'completed', sessionId, ...after })
  await vi.advanceTimersByTimeAsync(180)
  return after
}

function expectNotes(wrapper: VueWrapper) {
  const row = wrapper.get('section.queue li')
  expect(row.get('p').text()).toBe(notes.text)
  expect(row.get('blockquote').text()).toBe(quote.text)
  const shown = row.text()
  for (const file of files) expect(shown).toContain(file.entry)
  expect(wrapper.get<HTMLTextAreaElement>('form textarea').element.value).toBe(text)
}

it.each([
  { change: 'auch ohne den inzwischen verbrauchten Grundkontext', detach: false },
  { change: 'auch nach „Ohne Kontext“', detach: true }
])('hält den abgelehnten Auftrag nach Seitenverlust $change an', async ({ detach }) => {
  const chat = await openQueue([notes, short])
  const { wrapper, api, start, server, reply } = chat
  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ prompt: notes.text, references: [...files, quote], workContext })
  )

  // Die Antwort auf die Folgeabfrage erreicht die verlorene Seite nie.
  const reload = vi.fn(() => deferred<never>().promise)
  api.workContexts.sessions.mockImplementationOnce(reload)
  reply.resolve({ reason: 'invalid', referenceCount: 51 })
  await flushPromises()
  expect(reload).toHaveBeenCalledOnce()
  wrapper.unmount()
  await flushPromises()

  const waiting = { ...notes, id: expect.any(String) }
  expect(server.saved.items).toEqual([waiting, short])
  if (detach) {
    // Beim Wiederöffnen ist eine neuere Fassung verfügbar. Die alte bleibt angehängt, bis der Nutzer sie abwählt.
    api.workContexts.read.mockResolvedValue({
      value: { ...summary, revision: attached.revision + 1, entries: [goal], conflicts: [] }
    })
  }
  const reopened = mountWithApp(NativeChat, { props, api })
  await useWorkContextSessionsStore(reopened.pinia).load()
  await flushPromises()
  paused(reopened.wrapper, [notes.text, short.text])
  expectNotes(reopened.wrapper)
  if (detach) {
    api.answer(workContexts.detachSession, () => {
      api.workContexts.sessions.mockResolvedValue({
        value: { links: [{ ...link, role: 'none', attached: undefined }], uses: [] }
      })
      return { value: true }
    })
    const without = reopened.wrapper.get('.native-work-context .notice button.quiet')
    expect(without.text()).toBe('Ohne Kontext')
    await without.trigger('click')
    await flushPromises()
    expect(api.workContexts.detachSession).toHaveBeenCalledExactlyOnceWith({ session: sessionId })
    expect(reopened.wrapper.find('.native-work-context .notice').exists()).toBe(false)
  }
  await reopened.wrapper.get('section.queue .down').trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  expect(server.saved.items).toEqual([short, waiting])
  expect(start).toHaveBeenCalledOnce()

  await completeShort({ ...chat, ...reopened }, detach ? null : workContext)
  expect(start).toHaveBeenCalledTimes(2)
  paused(reopened.wrapper, [notes.text])
  expectNotes(reopened.wrapper)
  expect(server.saved.text).toBe(text)
  expect(server.saved.items).toEqual([waiting])
})

it.each([48, 49])(
  'startet einen nie abgelehnten Folgeauftrag mit %i Dateien und Zitat nach dem kurzen Auftrag automatisch',
  async (count) => {
    const next = { ...notes, references: files.slice(0, count) }
    const chat = await openQueue([short, next])
    const after = await completeShort(chat)
    expect(chat.start).toHaveBeenCalledTimes(2)
    expect(chat.start).toHaveBeenLastCalledWith({
      sessionId,
      commandId: expect.any(String),
      prompt: next.text,
      options: next.options,
      references: [...next.references, quote],
      after
    })
  }
)
