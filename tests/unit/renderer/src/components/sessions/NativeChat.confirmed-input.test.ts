/** Eine späte Bestätigung gilt nur für die im offenen Chat abgeschickte Eingabe. */
import { flushPromises } from '@vue/test-utils'
import { toRaw } from 'vue'
import { afterEach, expect, it, onTestFinished, vi } from 'vitest'
import NativeChat from '@src/renderer/src/components/sessions/NativeChat.vue'
import { useNativeChatStore } from '@src/renderer/src/stores/native-chat'
import { native, type NativeDraft } from '@src/shared/contract/native'
import { deferred } from '@tests/support/deferred'
import { fakeApi } from '@tests/unit/api-module'
import { mountWithApp, unmountLeftovers } from '@tests/unit/mount'
import { initial, running } from './native-chat-context-world'
import { heldStart, paused, props, started, task } from './native-chat-late-start-world'

afterEach(() => {
  unmountLeftovers()
  vi.useRealTimers()
})

const { sessionId } = props

async function reconnect({ api, wrapper }: Pick<Awaited<ReturnType<typeof heldStart>>, 'api' | 'wrapper'>) {
  api.emitFor('native.resynced', sessionId, { sessionId, disconnected: true })
  await flushPromises()
  await wrapper.get('.notice[role="alert"] button').trigger('click')
  await flushPromises()
  expect(api.native.snapshot).toHaveBeenCalledTimes(2)
  expect(wrapper.find('.notice[role="alert"]').exists()).toBe(false)
}

async function submitted(prompt = 'Los') {
  const chat = await heldStart({ items: [task('Danach')] })
  const field = chat.wrapper.get<HTMLTextAreaElement>('form textarea')
  await field.setValue(prompt)
  await field.trigger('keydown', { key: 'Enter' })
  await flushPromises()
  expect(chat.start).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ sessionId, prompt }))
  const accepted = started(chat.start.mock.calls[0]![0].commandId, prompt)
  async function confirm() {
    chat.reply.resolve({ value: accepted })
    await flushPromises()
    await vi.advanceTimersByTimeAsync(180)
    expect(chat.start).toHaveBeenCalledOnce()
  }
  return { ...chat, field, confirm }
}

it('leert nach Wiederverbindung erst bei Bestätigung die Eingabe und lässt den Folgeauftrag pausiert', async () => {
  const chat = await submitted()
  await vi.advanceTimersByTimeAsync(180)
  expect(chat.server.saved.text).toBe('Los')
  await reconnect(chat)
  expect(chat.field.element.value).toBe('Los')
  await chat.confirm()
  expect(chat.field.element.value).toBe('')
  expect(chat.server.saved.text).toBe('')
  paused(chat.wrapper, ['Danach'])
})

it.each(['Weiter', 'Los'])('behält nach Wiederverbindung die neue Eingabe „%s“', async (text) => {
  const chat = await submitted()
  await reconnect(chat)
  await chat.field.setValue('')
  await chat.field.setValue(text)
  await chat.confirm()
  expect(chat.field.element.value).toBe(text)
  expect(chat.server.saved.text).toBe(text)
})

it('bewahrt die bewusste Rückänderung auf den gesendeten Text auch ohne Verbindungsabbruch', async () => {
  const { field, confirm } = await submitted()
  await field.setValue('Weiter')
  await field.setValue('Los')
  await confirm()
  expect(field.element.value).toBe('Los')
})

function replaceWithSameText(field: HTMLTextAreaElement) {
  const text = field.value
  field.setRangeText(text, 0, text.length, 'end')
  field.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertFromPaste', data: text }))
}

it('bewahrt den in einem Schritt durch denselben Wortlaut ersetzten Auftrag', async () => {
  const { field, confirm, server } = await submitted()
  replaceWithSameText(field.element)
  await confirm()
  expect(field.element.value).toBe('Los')
  expect(server.saved.text).toBe('Los')
})

it.each(['vor', 'nach'])('leert die bestätigte lokale Eingabe bei Konflikt %s der Entwurfswahl', async (when) => {
  const { field, wrapper, conflict, confirm, server } = await submitted()
  await conflict({ text: 'Extern' })
  if (when === 'vor') {
    await confirm()
    expect(server.saved.text).toBe('Extern')
  }
  await wrapper.get('.queue .local').trigger('click')
  if (when === 'nach') await confirm()
  await vi.advanceTimersByTimeAsync(180)
  expect(field.element.value).toBe('')
  expect(server.saved.text).toBe('')
  paused(wrapper, ['Danach'])
})

it('bewahrt den gewählten fremden Entwurf auch bei gleichem Wortlaut', async () => {
  const { wrapper, field, conflict, confirm } = await submitted()
  await conflict({ text: 'Los' })
  await wrapper.get('.queue .stored').trigger('click')
  expect(wrapper.find('.queue .stored').exists()).toBe(false)
  await confirm()
  expect(field.element.value).toBe('Los')
})

it('lässt die Eingabe nach Wiederverbindung bei unklarem Ausgang stehen', async () => {
  const chat = await submitted()
  await reconnect(chat)
  chat.reply.resolve({ reason: 'unclear' })
  await flushPromises()
  expect(chat.field.element.value).toBe('Los')
  expect(chat.start).toHaveBeenCalledOnce()
})

it('verändert bei später Bestätigung den inzwischen neu geöffneten Chat nicht', async () => {
  const { wrapper, pinia, api, confirm } = await submitted()
  await vi.advanceTimersByTimeAsync(180)
  wrapper.unmount()
  const reopened = mountWithApp(NativeChat, { props, api, pinia }).wrapper
  await flushPromises()
  await confirm()
  expect(reopened.get<HTMLTextAreaElement>('form textarea').element.value).toBe('Los')
})

async function withContext(state = running) {
  const api = fakeApi()
  api.answer(native.capabilities, () => ({
    value: {
      version: '1',
      models: [{ id: 'm', efforts: [], defaultEffort: null, images: true }],
      features: { stream: 'confirmed', sandbox: 'confirmed', steer: 'confirmed', attachments: 'confirmed' },
      profiles: ['read-only']
    }
  }))
  api.answer(native.snapshot, () => ({ value: state }))
  api.answer(native.saveDraft, () => ({ value: true }))
  const { wrapper } = mountWithApp(NativeChat, { props, api })
  await flushPromises()
  return { wrapper, api, field: wrapper.get<HTMLTextAreaElement>('form textarea') }
}

async function submittedWithContext() {
  const { wrapper, api, field } = await withContext({
    ...initial,
    history: [{ commandId: 'earlier', prompt: 'Zitat', events: [] }]
  })
  const { start } = api.native
  const reply = deferred<Awaited<ReturnType<typeof start>>>()
  onTestFinished(() => reply.resolve({ reason: 'unclear' }))
  api.answer(native.start, () => reply.promise)
  await wrapper.get('.history .reply').trigger('click')
  await wrapper.get('form .glance').trigger('click')
  const files = [new File(['Inhalt'], 'A.txt')]
  await field.trigger('drop', { dataTransfer: { files, types: ['Files'], getData: () => '' } })
  await field.setValue('Los')
  await field.trigger('keydown', { key: 'Enter' })
  await flushPromises()
  const references: NativeDraft['references'] = [
    { kind: 'glance' },
    { kind: 'attachment', name: 'A.txt' },
    { kind: 'quote', text: 'Zitat' }
  ]
  expect(start).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      sessionId,
      prompt: 'Los',
      attachments: [{ name: 'A.txt', text: 'Inhalt' }],
      references
    })
  )
  const { commandId, prompt } = start.mock.calls[0]![0]
  async function confirm() {
    reply.resolve({ value: started(commandId, prompt, references) })
    await flushPromises()
    expect(start).toHaveBeenCalledOnce()
  }
  return { wrapper, field, confirm, draft: useNativeChatStore().draftFor(sessionId) }
}

it.each(['Weiter', 'Los'])(
  'entfernt neben der neuen Eingabe „%s“ das gesendete Zitat, die Datei und den Bildverweis',
  async (text) => {
    const { wrapper, field, confirm, draft } = await submittedWithContext()
    await field.setValue('')
    await field.setValue(text)
    await confirm()
    expect(field.element.value).toBe(text)
    expect(wrapper.find('form .quote').exists()).toBe(false)
    expect(wrapper.find('form .attached').exists()).toBe(false)
    expect(draft).toMatchObject({ text, quote: '', attachments: [], references: [] })
  }
)

it('entfernt die bestätigte Eingabe auch nach dem Entfernen des Zitats', async () => {
  const { wrapper, field, confirm } = await submittedWithContext()
  await wrapper.get('form .quote button').trigger('click')
  await confirm()
  expect(field.element.value).toBe('')
  expect(wrapper.find('form .attached').exists()).toBe(false)
})

it('behält erneut gewähltes Zitat und Bild, entfernt aber den bestätigten Text und die Datei', async () => {
  const { wrapper, field, confirm, draft } = await submittedWithContext()
  await wrapper.get('form .quote button').trigger('click')
  await wrapper.get('.history .reply').trigger('click')
  await wrapper.get('form .remove-reference').trigger('click')
  await wrapper.get('form .glance').trigger('click')
  await confirm()
  expect(field.element.value).toBe('')
  expect(wrapper.get('form .quote span').text()).toBe('Zitat')
  expect(wrapper.findAll('form .attached')).toHaveLength(1)
  expect(wrapper.find('form .attachment').exists()).toBe(false)
  expect(draft).toMatchObject({ text: '', quote: 'Zitat', attachments: [], references: [{ kind: 'glance' }] })
})

it('behält das direkt erneut gewählte Zitat und entfernt alle anderen bestätigten Teile', async () => {
  const { wrapper, field, confirm, draft } = await submittedWithContext()
  await wrapper.get('.history .reply').trigger('click')
  await confirm()
  expect(field.element.value).toBe('')
  expect(wrapper.get('form .quote span').text()).toBe('Zitat')
  expect(draft).toMatchObject({ text: '', quote: 'Zitat', attachments: [], references: [] })
})

it('beachtet auch die Rückänderung von Text und Zitat im gemeinsamen Entwurf ohne Eingabeereignis', async () => {
  const { wrapper, field, confirm, draft } = await submittedWithContext()
  draft.text = 'Weiter'
  draft.quote = 'Anderes Zitat'
  draft.text = 'Los'
  draft.quote = 'Zitat'
  await confirm()
  expect(field.element.value).toBe('Los')
  expect(wrapper.get('form .quote span').text()).toBe('Zitat')
})

async function expectAttachment({ wrapper, draft }: Awaited<ReturnType<typeof submittedWithContext>>, file: File) {
  expect(draft.attachments).toHaveLength(1)
  expect(toRaw(draft.attachments[0])).toBe(file)
  expect(draft.references).toEqual([{ kind: 'attachment', name: file.name }])
  await wrapper.get('form .attachment').trigger('click')
  await flushPromises()
  expect(wrapper.get('dialog pre').text()).toBe('Geändert')
}

it('sperrt den Datei-Drop bis zur Startbestätigung und erlaubt danach den gleichnamigen Anhang', async () => {
  const chat = await submittedWithContext()
  const { wrapper, field, draft } = chat
  const original = draft.attachments[0]
  const file = new File(['Geändert'], 'A.txt')
  const drop = (item: File) =>
    field.trigger('drop', { dataTransfer: { files: [item], types: ['Files'], getData: () => '' } })
  await drop(file)
  expect(wrapper.find('.collision').exists()).toBe(false)
  expect(wrapper.get('form .attachment').text()).toBe('A.txt')
  expect(draft.attachments).toHaveLength(1)
  expect(draft.attachments[0]).toBe(original)
  await chat.confirm()
  expect(wrapper.find('form .attached').exists()).toBe(false)
  expect(draft.attachments).toEqual([])
  await drop(new File(['Neu'], 'A.txt'))
  expect(wrapper.get('form .attachment').text()).toBe('A.txt')
  await drop(file)
  await wrapper.get('.collision button:last-child').trigger('click')
  await expectAttachment(chat, file)
})

it('behält eine inzwischen im gemeinsamen Entwurf ersetzte Datei mit gleichem Namen und ihrem Verweis', async () => {
  const chat = await submittedWithContext()
  const file = new File(['Geändert'], 'A.txt')
  // Wie bei resolveCollision wird nur die Datei ausgetauscht, ihr Verweis bleibt stehen.
  chat.draft.attachments = [file]
  await chat.confirm()
  expect(chat.field.element.value).toBe('')
  await expectAttachment(chat, file)
})

it.each([
  { stored: false, when: 'vor' },
  { stored: false, when: 'nach' },
  { stored: true, when: 'vor' },
  { stored: true, when: 'nach' }
])('beachtet die Bestätigung des Zwischenrufs $when der Entwurfswahl (fremd $stored)', async ({ stored, when }) => {
  const { api, wrapper, server, conflict } = await heldStart({}, running)
  const reply = deferred<Awaited<ReturnType<typeof api.native.steer>>>()
  onTestFinished(() => reply.resolve({ reason: 'unclear' }))
  api.answer(native.steer, () => reply.promise)
  const field = wrapper.get<HTMLTextAreaElement>('form textarea')
  await field.setValue('Warte')
  await wrapper.get('.steer').trigger('click')
  await flushPromises()
  expect(api.native.steer).toHaveBeenCalledExactlyOnceWith({ sessionId, runId: 'run', text: 'Warte' })
  await conflict({ text: stored ? 'Warte' : 'Extern' })
  async function confirm() {
    reply.resolve({ value: true })
    await flushPromises()
  }
  if (when === 'vor') {
    await confirm()
    expect(field.element.value).toBe('')
    expect(server.saved.text).toBe(stored ? 'Warte' : 'Extern')
  }
  await wrapper.get(stored ? '.queue .stored' : '.queue .local').trigger('click')
  if (when === 'nach') await confirm()
  await vi.advanceTimersByTimeAsync(180)
  expect(field.element.value).toBe(stored ? 'Warte' : '')
  expect(server.saved.text).toBe(stored ? 'Warte' : '')
})

async function steering(text = 'Warte') {
  const { wrapper, api, field } = await withContext()
  const reply = deferred<Awaited<ReturnType<typeof api.native.steer>>>()
  onTestFinished(() => reply.resolve({ reason: 'unclear' }))
  api.answer(native.steer, () => reply.promise)
  await field.setValue(text)
  await wrapper.get('.steer').trigger('click')
  await flushPromises()
  expect(api.native.steer).toHaveBeenCalledExactlyOnceWith({ sessionId, runId: 'run', text })
  async function confirm() {
    reply.resolve({ value: true })
    await flushPromises()
    expect(api.native.steer).toHaveBeenCalledOnce()
  }
  return { wrapper, api, field, reply, confirm }
}

const pdf = '/demo/Plan.pdf'
it.each(['Auftrag', 'Zwischenruf'])('bewahrt beim %s den erneut eingefügten identischen PDF-Pfad', async (action) => {
  const { field, api, confirm } = action === 'Auftrag' ? await submitted(pdf) : await steering(pdf)
  vi.mocked(api.pathOfFile).mockReturnValue(pdf)
  field.element.setSelectionRange(0, pdf.length)
  await field.trigger('paste', { clipboardData: { files: [new File(['Inhalt'], 'Plan.pdf')] } })
  expect(field.element.selectionStart).toBe(pdf.length)
  await confirm()
  expect(field.element.value).toBe(pdf)
})

it.each(['Auftrag', 'Zwischenruf'])(
  'leert beim %s den Text nach fehlendem Pfad und abgewiesenem Anhang',
  async (action) => {
    const { wrapper, field, api, confirm } = action === 'Auftrag' ? await submitted(pdf) : await steering(pdf)
    vi.mocked(api.pathOfFile).mockReturnValue('')
    field.element.setSelectionRange(0, pdf.length)
    await field.trigger('paste', { clipboardData: { files: [new File(['Inhalt'], 'Plan.pdf')] } })
    expect(wrapper.get('form [role="alert"]').text()).toContain('Dateipfad')
    await field.trigger('paste', { clipboardData: { files: [new File(['Text'], 'Notiz.txt')] } })
    expect(wrapper.find('form .attachment').exists()).toBe(false)
    expect(field.element.value).toBe(pdf)
    await confirm()
    expect(field.element.value).toBe('')
  }
)

it('bewahrt den in einem Schritt durch denselben Wortlaut ersetzten Zwischenruf', async () => {
  const { field, reply } = await steering()
  replaceWithSameText(field.element)
  reply.resolve({ value: true })
  await flushPromises()
  expect(field.element.value).toBe('Warte')
})

it('leert den bestätigten Zwischenruf auch nach Auswahl und Entfernen eines Zitats', async () => {
  const { wrapper, field, reply } = await steering()
  await wrapper.get('.history .reply').trigger('click')
  await wrapper.get('form .quote button').trigger('click')
  reply.resolve({ value: true })
  await flushPromises()
  expect(field.element.value).toBe('')
})

it.each([false, true])(
  'leert nach Wiederverbindung nur den bestätigten Zwischenruf (neue Eingabe %s)',
  async (edited) => {
    const { api, wrapper, field, reply } = await steering()
    await reconnect({ api, wrapper })
    expect(field.element.value).toBe('Warte')
    if (edited) {
      await field.setValue('')
      await field.setValue('Warte')
    }
    reply.resolve({ value: true })
    await flushPromises()
    expect(field.element.value).toBe(edited ? 'Warte' : '')
    expect(api.native.steer).toHaveBeenCalledOnce()
  }
)
