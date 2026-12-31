/** Der Hauptprozess zählt auch den Grundkontext. Die Ablehnung gehört nur zum abgeschickten Auftrag. */
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { parse } from 'valibot'
import { afterEach, expect, it, vi } from 'vitest'
import NativeChat from '@src/renderer/src/components/sessions/NativeChat.vue'
import { setLanguage } from '@src/renderer/src/composables/use-i18n'
import { useNativeChatStore } from '@src/renderer/src/stores/native-chat'
import { entryPath } from '@src/shared/brands'
import { native } from '@src/shared/contract/native'
import { mountWithApp, unmountLeftovers } from '@tests/unit/mount'
import { attached, id, link, open } from './native-chat-context-world'
import { heldStart, paused, props, started, task } from './native-chat-late-start-world'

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
  const { wrapper, start, reply, server } = await heldStart({ items: [first, second] })
  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ commandId: first.id, prompt: text, references: [...files, quoted] })
  )
  reply.resolve({ ...refusal, refusedCommandId: first.id })
  await flushPromises()
  paused(wrapper, [text, second.text])
  const rows = wrapper.findAll('section.queue li')
  expect(rows[0]!.text()).toContain(warning)
  expect(rows[1]!.text()).not.toContain(warning)
  expect(rows[1]!.find('.recover').exists()).toBe(false)
  expect(wrapper.text()).not.toContain('Start nicht bestätigt.')
  await rows[0]!.get('.down').trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  expect(server.saved.items).toEqual([second, first])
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
  reply.resolve({ ...refusal, refusedCommandId: first.id })
  await vi.advanceTimersByTimeAsync(180)
  paused(reopened, [second.text])
  expect(reopened.text()).not.toContain(warning)
  expect(reopened.find('section.queue .recover').exists()).toBe(false)
  expect(start).toHaveBeenCalledOnce()
})

it('ordnet eine fremde Ablehnungskennung keinem der beiden Aufträge zu', async () => {
  const { wrapper, start, reply } = await heldStart({ items: [first, second] })
  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  reply.resolve({ ...refusal, refusedCommandId: second.id })
  await flushPromises()
  expect(wrapper.text()).not.toContain(warning)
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
