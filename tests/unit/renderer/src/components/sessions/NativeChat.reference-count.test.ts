/** Der Hauptprozess zählt auch den Grundkontext. Die Ablehnung gehört nur zum abgeschickten Auftrag. */
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { parse } from 'valibot'
import { afterEach, expect, it, vi } from 'vitest'
import NativeChat from '@src/renderer/src/components/sessions/NativeChat.vue'
import { setLanguage } from '@src/renderer/src/composables/use-i18n'
import { manualStart } from '@src/shared/sessions/native-queue-ids'
import { useWorkContextSessionsStore } from '@src/renderer/src/stores/work-context-sessions'
import { useNativeChatStore } from '@src/renderer/src/stores/native-chat'
import { entryPath } from '@src/shared/brands'
import { native } from '@src/shared/contract/native'
import { runId as runIdSchema } from '@src/shared/sessions/native-values'
import { mountWithApp, unmountLeftovers } from '@tests/unit/mount'
import { attached, goal, id, layouts, link, open, rights, summary } from './native-chat-context-world'
import { editQueued, heldStart, paused, props, started, task } from './native-chat-late-start-world'

afterEach(() => {
  unmountLeftovers()
  vi.useRealTimers()
})

const files = Array.from({ length: 49 }, (_, n) => ({ kind: 'file' as const, entry: entryPath(`Notiz-${n}.txt`) }))
const text = 'Prüfe die Notizen'
const quote = 'Hallo'
const selection = { text, quote, references: files }
const quoted = { kind: 'quote' as const, text: quote }
const warning = 'Dieser Auftrag enthält 51 Verweise, zulässig sind höchstens 50.'
const refusal = { reason: 'invalid', referenceCount: 51 } as const
const first = { ...task(text, 'one'), ...selection }
const second = task('Danach', 'two')

function expectSelection(wrapper: VueWrapper) {
  expect(wrapper.get<HTMLTextAreaElement>('form textarea').element.value).toBe(text)
  expect(wrapper.get('form .quote span').text()).toBe(quote)
  expect(wrapper.findAll('form .attached').map((chip) => chip.text())).toEqual(files.map((file) => file.entry))
}

it('behält nach 51 Verweisen auch das Zitat und den Grundkontext und sendet erst auf neuen Klick mit 50', async () => {
  const { wrapper, start, pinia } = await open([link])
  start.mockResolvedValueOnce(parse(native.start.output, refusal))
  Object.assign(useNativeChatStore(pinia).draftFor(props.sessionId), { ...selection, references: [...files] })
  await flushPromises()
  const send = wrapper.get('form .send')
  expect(send.attributes('aria-label')).toBe('Mit Kontext senden')
  await send.trigger('click')
  await flushPromises()
  const workContext = { id, ...attached }
  expect(start).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ prompt: text, references: [...files, quoted], workContext })
  )
  expect(wrapper.get('.notice[role="alert"]').text()).toContain(warning)
  expectSelection(wrapper)
  expect(wrapper.get('.native-work-context .attachment [role="status"]').text()).toBe('Angehängt · Noch nicht gesendet')

  await wrapper.get('form .remove-reference').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenCalledOnce()
  expect(wrapper.text()).not.toContain(warning)
  expect(send.attributes('aria-label')).toBe('Mit Kontext senden')
  await send.trigger('click')
  await flushPromises()
  expect(start).toHaveBeenCalledTimes(2)
  expect(start).toHaveBeenLastCalledWith(
    expect.objectContaining({ prompt: text, references: [...files.slice(1), quoted], workContext })
  )
  expect(wrapper.find('.notice[role="alert"]').exists()).toBe(false)
  expect(wrapper.get<HTMLTextAreaElement>('form textarea').element.value).toBe('')
  expect(wrapper.find('form .quote, form .attached').exists()).toBe(false)
})

it('zeigt die gemeldete Zahl und unterscheidet den nächsten ungültigen Dateiverweis', async () => {
  const { wrapper, api, reply, start } = await heldStart(selection)
  const field = wrapper.get('form textarea')
  await field.trigger('keydown', { key: 'Enter' })
  reply.resolve({ ...refusal, referenceCount: 52 })
  await flushPromises()
  setLanguage('en')
  await flushPromises()
  expect(wrapper.get('.notice[role="alert"]').text()).toContain('This request has 52 references and the limit is 50.')
  setLanguage('de')
  api.answer(native.start, () => ({ reason: 'invalid' }))
  await field.trigger('keydown', { key: 'Enter' })
  await flushPromises()
  expect(start).toHaveBeenCalledTimes(2)
  expect(wrapper.get('.notice[role="alert"]').text()).toContain('Datei nicht lesbar.')
  expect(wrapper.text()).not.toContain('52 Verweise')
  expectSelection(wrapper)
})

it('zeigt den Grund an der abgelehnten Zeile und lässt nur diese als Entwurf übernehmen', async () => {
  const { wrapper, start, reply, server, api } = await heldStart({ items: [first, second] })
  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ commandId: first.id, prompt: text, references: [...files, quoted] })
  )
  reply.resolve(refusal)
  await flushPromises()
  paused(wrapper, [text, second.text])
  expect(api.native.saveDraft).toHaveBeenCalledOnce()
  const successor = { ...first, id: server.saved.items[0]!.id }
  expect(manualStart(successor.id)).toBe(true)
  expect(server.saved.items).toEqual([successor, second])
  const rows = wrapper.findAll('section.queue li')
  expect(rows[0]!.text()).toContain(warning)
  expect(rows[1]!.text()).not.toContain(warning)
  expect(rows[1]!.find('.recover').exists()).toBe(false)
  expect(wrapper.text()).not.toContain('Start nicht bestätigt.')
  await rows[0]!.get('.down').trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  expect(server.saved.items).toEqual([second, successor])
  expect(wrapper.get('section.queue li').text()).not.toContain(warning)
  expect(wrapper.get('section.queue li:last-child').text()).toContain(warning)
  expect(wrapper.get('.queue .next').text()).toBe('Nächste senden')

  await wrapper.get('section.queue li:last-child .recover').trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  expectSelection(wrapper)
  expect(wrapper.text()).not.toContain(warning)
  expect(server.saved).toMatchObject({ ...selection, items: [second] })
  paused(wrapper, [second.text])
  expect(start).toHaveBeenCalledOnce()
})

it('markiert bei verspäteter Ablehnung nach erneutem Öffnen keinen nachgerückten Auftrag', async () => {
  const { wrapper, pinia, api, start, server, reply } = await heldStart({ items: [first, second] })
  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ commandId: first.id }))
  wrapper.unmount()
  server.state = started(first.id, first.text)
  const reopened = mountWithApp(NativeChat, { props, api, pinia }).wrapper
  await flushPromises()
  reply.resolve(refusal)
  await vi.advanceTimersByTimeAsync(180)
  paused(reopened, [second.text])
  expect(reopened.text()).not.toContain(warning)
  expect(reopened.find('section.queue .recover').exists()).toBe(false)
  expect(start).toHaveBeenCalledOnce()
})

it('ordnet eine fremde Ablehnungskennung keinem der beiden Aufträge zu', async () => {
  const { wrapper, start, reply, server, api } = await heldStart({ items: [first, second] })
  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  reply.resolve({ reason: 'invalid', refusedCommandId: second.id })
  await flushPromises()
  expect(wrapper.text()).not.toContain(warning)
  expect(server.saved.items).toEqual([first, second])
  expect(api.native.saveDraft).not.toHaveBeenCalled()
  expect(wrapper.get('section.queue [role="alert"]').text()).toContain('Start nicht bestätigt.')
  expect(wrapper.find('section.queue .recover').exists()).toBe(false)
  paused(wrapper, [first.text, second.text])
  expect(start).toHaveBeenCalledOnce()
})

it('wiederholt die abgelehnte Zeile auch nach Abschluss eines vorgezogenen Auftrags nicht automatisch', async () => {
  const { wrapper, start, reply, api } = await heldStart({ items: [first, second] })
  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  reply.resolve(refusal)
  await flushPromises()
  expect(wrapper.get('section.queue li').text()).toContain(warning)
  await wrapper.get('section.queue .down').trigger('click')
  const accepted = started(second.id, second.text)
  api.answer(native.start, () => ({ value: accepted }))
  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenLastCalledWith(expect.objectContaining({ commandId: second.id, prompt: second.text }))
  const { sessionId, runId } = accepted.snapshot
  api.emitFor('native.updated', sessionId, { kind: 'completed', sessionId, runId, sequence: 2 })
  await vi.advanceTimersByTimeAsync(180)
  expect(start).toHaveBeenCalledTimes(2)
  paused(wrapper, [first.text])
  expect(wrapper.get('section.queue li').text()).toContain(warning)
})

it('zeigt eine späte Anzahl nach dem Entfernen einer Datei nicht am korrigierten Entwurf', async () => {
  const { wrapper, start, reply, server } = await heldStart(selection)
  await wrapper.get('form textarea').trigger('keydown', { key: 'Enter' })
  await flushPromises()
  expect(start).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ references: [...files, quoted] }))
  await wrapper.get('form .remove-reference').trigger('click')
  expect(wrapper.findAll('form .attached')).toHaveLength(48)
  reply.resolve(refusal)
  await vi.advanceTimersByTimeAsync(180)
  expect(wrapper.find('.notice[role="alert"]').exists()).toBe(false)
  expect(server.saved).toMatchObject({ text, quote, references: files.slice(1) })
  expect(start).toHaveBeenCalledOnce()
})

it('ändert bei einer späten Ablehnung keine fremde Fassung mit derselben Kennung', async () => {
  const { wrapper, pinia, api, start, server, reply } = await heldStart({ items: [first, second] })
  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ commandId: first.id }))
  wrapper.unmount()
  const changed = { ...first, quote: 'Anderes Zitat' }
  server.saved = { ...server.saved, revision: 'r2', items: [changed, second] }
  const reopened = mountWithApp(NativeChat, { props, api, pinia }).wrapper
  await flushPromises()
  expect(reopened.get('section.queue li blockquote').text()).toBe(changed.quote)
  reply.resolve(refusal)
  await vi.advanceTimersByTimeAsync(180)
  expect(reopened.find('section.queue [role="alert"]').exists()).toBe(false)
  expect(reopened.text()).not.toContain(warning)
  expect(api.native.saveDraft).not.toHaveBeenCalled()
  expect(server.saved.items).toEqual([changed, second])
  expect(start).toHaveBeenCalledOnce()
})

async function queuedWithContext() {
  const chat = await heldStart({ items: [first, second] })
  const { wrapper, pinia, api, start, reply } = chat
  api.workContexts.sessions.mockResolvedValue({ value: { links: [link], uses: [] } })
  api.workContexts.read.mockResolvedValue({ value: { ...summary, entries: [goal], conflicts: [] } })
  api.workContexts.structure.mockResolvedValue({ value: layouts })
  api.workContexts.access.mockResolvedValue({ value: { sections: rights, grants: [] } })
  await useWorkContextSessionsStore(pinia).load()
  await flushPromises()
  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ commandId: first.id, references: [...files, quoted], workContext: { id, ...attached } })
  )
  reply.resolve(refusal)
  await flushPromises()
  expect(wrapper.get('section.queue li').text()).toContain(warning)
  return chat
}

it.each([text, 'Geänderter Auftrag'])(
  'wartet nach Kaltstart und Verbrauch des Grundkontexts für „%s“ auf den eigenen Klick',
  async (prompt) => {
    const { wrapper, api, start, server } = await queuedWithContext()
    if (prompt !== text) await editQueued(wrapper, prompt)
    await wrapper.get('section.queue .down').trigger('click')
    await vi.advanceTimersByTimeAsync(180)
    const commandId = server.saved.items[1]!.id
    const saved = { ...first, id: commandId, text: prompt }
    expect(server.saved.items).toEqual([second, saved])
    wrapper.unmount()

    const reopened = mountWithApp(NativeChat, { props, api })
    await useWorkContextSessionsStore(reopened.pinia).load()
    await flushPromises()
    paused(reopened.wrapper, [second.text, prompt])
    expect(start).toHaveBeenCalledOnce()
    const accepted = started(second.id, second.text)
    const { sessionId, runId } = accepted.snapshot
    api.answer(native.start, () => ({ value: accepted }))
    api.workContexts.sessions.mockResolvedValue({
      value: {
        links: [{ ...link, attached: undefined }],
        uses: [
          {
            session: sessionId,
            contextId: id,
            revision: attached.revision,
            commandId: second.id,
            at: 2,
            outcome: 'sent'
          }
        ]
      }
    })
    await reopened.wrapper.get('.queue .next').trigger('click')
    await flushPromises()
    expect(start).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ commandId: second.id, workContext: { id, ...attached } })
    )
    api.emitFor('native.updated', sessionId, { kind: 'completed', sessionId, runId, sequence: 2 })
    await vi.advanceTimersByTimeAsync(180)
    expect(start).toHaveBeenCalledTimes(2)
    paused(reopened.wrapper, [prompt])
    expect(reopened.wrapper.text()).not.toContain(warning)
    expect(reopened.wrapper.get('section.queue li .recover').text()).toBe('In den Entwurf übernehmen')
    expect(server.saved.items).toEqual([saved])
    expect(manualStart(commandId)).toBe(true)

    api.answer(native.start, () => ({ reason: 'busy' }))
    await reopened.wrapper.get('.queue .next').trigger('click')
    await flushPromises()
    expect(start).toHaveBeenCalledTimes(3)
    expect(start).toHaveBeenLastCalledWith({
      sessionId,
      commandId,
      prompt,
      options: first.options,
      references: [...files, quoted]
    })
  }
)

it('sendet bei fehlgeschlagener Sicherung der manuellen Kennung auch auf den nächsten Klick nicht', async () => {
  const { wrapper, start, reply, api, server } = await heldStart({ items: [first, second] })
  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  const save = api.native.saveDraft
  save.mockResolvedValueOnce({ reason: 'storage' }).mockResolvedValueOnce({ reason: 'storage' })
  reply.resolve(refusal)
  await flushPromises()
  expect(save).toHaveBeenCalledOnce()
  const pending = save.mock.calls[0]![0].draft.items
  expect(manualStart(pending[0]!.id)).toBe(true)
  expect(wrapper.get('section.queue li').text()).toContain(warning)
  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  expect(save).toHaveBeenCalledTimes(2)
  expect(save.mock.calls[1]![0].draft.items).toEqual(pending)
  expect(server.saved.items).toEqual([first, second])
  expect(start).toHaveBeenCalledOnce()
  await wrapper.get('.queue .retry-draft').trigger('click')
  await flushPromises()
  expect(server.saved.items).toEqual(pending)
  expect(start).toHaveBeenCalledOnce()
})

const changedText = 'Vergleiche die Notizen'

async function sameEditInTwoWindows() {
  const { wrapper: other, api, reply, server, start } = await heldStart({ items: [first] })
  const { wrapper, pinia } = mountWithApp(NativeChat, { props, api })
  api.workContexts.sessions.mockResolvedValue({ value: { links: [link], uses: [] } })
  api.workContexts.read.mockResolvedValue({ value: { ...summary, entries: [goal], conflicts: [] } })
  api.workContexts.structure.mockResolvedValue({ value: layouts })
  api.workContexts.access.mockResolvedValue({ value: { sections: rights, grants: [] } })
  await useWorkContextSessionsStore(pinia).load()
  await flushPromises()
  // Nur im anderen Fenster läuft die Frist der Entwurfssicherung vor der Startantwort ab.
  await editQueued(other, changedText)
  await vi.advanceTimersByTimeAsync(90)
  await editQueued(wrapper, changedText)
  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  const save = api.native.saveDraft
  expect(save).not.toHaveBeenCalled()
  expect(start).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      commandId: expect.stringMatching(/^send:.*:one$/),
      prompt: changedText,
      references: [...files, quoted],
      workContext: { id, ...attached }
    })
  )
  await vi.advanceTimersByTimeAsync(90)
  expect(save).toHaveBeenCalledOnce()
  const foreign = { ...first, text: changedText, id: server.saved.items[0]!.id }
  expect(foreign.id).toMatch(/^edit:.*:one$/)
  expect(server.saved.items).toEqual([foreign])
  reply.resolve(refusal)
  await flushPromises()
  expect(save).toHaveBeenCalledTimes(2)
  await expect(save.mock.results[1]!.value).resolves.toEqual({ reason: 'busy' })
  const attempted = save.mock.calls[1]![0].draft.items
  expect(attempted).toEqual([{ ...foreign, id: expect.any(String) }])
  expect(manualStart(attempted[0]!.id)).toBe(true)
  expect(server.saved.items).toEqual([foreign])
  expect(wrapper.get('section.queue li').text()).toContain(warning)
  other.unmount()
  return { wrapper, api, server, start }
}

it('lässt beim Abgleich dieselbe Zeile erst nach der Wahl in den Entwurf übernehmen', async () => {
  const { wrapper, server, start } = await sameEditInTwoWindows()
  const recover = 'section.queue .recover:not(:disabled)'
  expect(wrapper.find(recover).exists()).toBe(false)
  await wrapper.get('.queue .local').trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  expect(server.saved.items).toHaveLength(1)
  expect(manualStart(server.saved.items[0]!.id)).toBe(true)
  await wrapper.get(recover).trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  expect(server.saved).toMatchObject({ text: changedText, quote, references: files, items: [] })
  expect(start).toHaveBeenCalledOnce()
})

async function queueAheadOfEdit(choice: string) {
  const chat = await sameEditInTwoWindows()
  const { wrapper, api, server, start } = chat
  await wrapper.get(`.queue .${choice}`).trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  expect(wrapper.find('.queue .stored').exists()).toBe(false)
  paused(wrapper, [changedText])
  expect(start).toHaveBeenCalledOnce()

  // Ein eigener Auftrag verbraucht den Grundkontext. Währenddessen einen zweiten einreihen und vorziehen.
  const sessionId = props.sessionId
  api.answer(native.start, ({ commandId, prompt }) => {
    server.state = started(commandId, prompt)
    api.workContexts.sessions.mockResolvedValue({
      value: {
        links: [{ ...link, attached: undefined }],
        uses: [{ session: sessionId, contextId: id, revision: attached.revision, commandId, at: 2, outcome: 'sent' }]
      }
    })
    return { value: server.state }
  })
  const field = wrapper.get('form textarea')
  await field.setValue('Lies das Projektziel')
  await field.trigger('keydown', { key: 'Enter' })
  await flushPromises()
  expect(start).toHaveBeenNthCalledWith(
    2,
    expect.objectContaining({ prompt: 'Lies das Projektziel', workContext: { id, ...attached } })
  )
  await field.setValue(second.text)
  await wrapper.get('.enqueue').trigger('click')
  await wrapper.get('section.queue .down').trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  const ahead = { ...second, id: server.saved.items[0]!.id }
  const edited = { ...first, text: changedText, id: server.saved.items[1]!.id }
  expect(server.saved.items).toEqual([ahead, edited])
  return { ...chat, ahead, edited }
}

it.each([
  { choice: 'local', restart: false },
  { choice: 'stored', restart: false },
  { choice: 'local', restart: true },
  { choice: 'stored', restart: true }
])(
  'verlangt nach gleicher Bearbeitung in zwei Fenstern einen eigenen Klick (Wahl $choice, Neustart $restart)',
  async ({ choice, restart }) => {
    const { wrapper, api, server, start, ahead, edited } = await queueAheadOfEdit(choice)
    if (restart) wrapper.unmount()
    const view = restart ? mountWithApp(NativeChat, { props, api }).wrapper : wrapper
    await flushPromises()
    const { sessionId } = props
    api.emitFor('native.updated', sessionId, {
      kind: 'completed',
      sessionId,
      runId: parse(runIdSchema, 'run'),
      sequence: 2
    })
    await flushPromises()
    paused(view, [ahead.text, edited.text])
    const accepted = started(ahead.id, ahead.text)
    const next = { runId: parse(runIdSchema, 'vorgezogen'), sequence: 3 }
    api.answer(native.start, () => ({
      value: {
        snapshot: { ...accepted.snapshot, ...next },
        history: accepted.history.map((row) => ({ ...row, events: row.events.map((event) => ({ ...event, ...next })) }))
      }
    }))
    await view.get('.queue .next').trigger('click')
    await flushPromises()
    const { id: commandId, text: prompt, options } = ahead
    expect(start).toHaveBeenNthCalledWith(3, { sessionId, commandId, prompt, options, references: [] })
    api.answer(native.start, () => ({ reason: 'busy' }))
    api.emitFor('native.updated', sessionId, { kind: 'completed', sessionId, runId: next.runId, sequence: 4 })
    await vi.advanceTimersByTimeAsync(180)
    expect(start).toHaveBeenCalledTimes(3)
    paused(view, [edited.text])
    expect(server.saved.items).toEqual([edited])
    expect(manualStart(edited.id)).toBe(true)
    await view.get('.queue .next').trigger('click')
    await flushPromises()
    expect(start).toHaveBeenCalledTimes(4)
    expect(start).toHaveBeenLastCalledWith({
      sessionId,
      commandId: edited.id,
      prompt: edited.text,
      options: edited.options,
      references: [...files, quoted]
    })
  }
)
