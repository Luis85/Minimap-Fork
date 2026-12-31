/** Erneut gewählte Verweise gehören nach einer späten Startbestätigung zur nächsten Eingabe. */
import { flushPromises, type DOMWrapper, type VueWrapper } from '@vue/test-utils'
import { afterEach, expect, it, onTestFinished, vi } from 'vitest'
import NativeChat from '@src/renderer/src/components/sessions/NativeChat.vue'
import { addReference } from '@src/renderer/src/sessions/native-references'
import { useDragStore } from '@src/renderer/src/stores/drag'
import { useEnvironmentStore } from '@src/renderer/src/stores/environment'
import { entryPath } from '@src/shared/brands'
import { native, type NativeDraft } from '@src/shared/contract/native'
import type { SavedDraft } from '@src/shared/sessions/native-draft'
import { deferred } from '@tests/support/deferred'
import { fakeApi } from '@tests/unit/api-module'
import { mountWithApp, unmountLeftovers } from '@tests/unit/mount'
import { initial } from './native-chat-context-world'
import { props, started } from './native-chat-late-start-world'

afterEach(() => {
  unmountLeftovers()
  vi.useRealTimers()
})

const { sessionId } = props

type ReferenceComposer = { wrapper: VueWrapper; field: Pick<DOMWrapper<HTMLTextAreaElement>, 'element'> }
const projectFile = entryPath('A.txt')

async function chooseFile({ wrapper, field }: ReferenceComposer, text: string, remaining: string) {
  expect(field.element.disabled || field.element.readOnly).toBe(false)
  field.element.setRangeText(text, 0, field.element.value.length, 'end')
  field.element.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }))
  await flushPromises()
  expect(field.element.value).toBe(text)
  expect(wrapper.get<HTMLInputElement>('form .picker input[type="search"]').element.value).toBe('A')
  const option = wrapper.get<HTMLButtonElement>(
    'form .picker [role="listbox"][aria-label="Dateien"] button[role="option"][title="A.txt"]'
  )
  expect(option.isVisible()).toBe(true)
  expect(option.element.disabled).toBe(false)
  await option.trigger('click')
  expect(wrapper.find('form .picker').exists()).toBe(false)
  expect(field.element.value).toBe(remaining)
}

async function chooseGlance({ wrapper }: ReferenceComposer) {
  const button = wrapper.get<HTMLButtonElement>('form .glance')
  expect(button.element.disabled).toBe(false)
  await button.trigger('click')
}

function expectReference(wrapper: VueWrapper, label: string) {
  expect(wrapper.findAll('form .attached').map((chip) => chip.text())).toEqual([label])
}

async function submittedWithReference(
  reference: NativeDraft['references'][number],
  choose: (chat: ReferenceComposer) => Promise<void>
) {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  const api = fakeApi()
  const { start } = api.native
  const reply = deferred<Awaited<ReturnType<typeof start>>>()
  onTestFinished(() => reply.resolve({ reason: 'unclear' }))
  let saved: SavedDraft = { revision: 'r1', text: '', quote: '', references: [], items: [] }
  api.answer(native.capabilities, () => ({
    value: {
      version: '1',
      models: [{ id: 'm', efforts: [], defaultEffort: null, images: true }],
      features: { stream: 'confirmed', sandbox: 'confirmed', references: 'confirmed', attachments: 'confirmed' },
      profiles: ['read-only']
    }
  }))
  api.answer(native.files, () => ({ value: [projectFile] }))
  api.answer(native.snapshot, () => ({ value: { ...initial, draft: saved } }))
  api.answer(native.start, () => reply.promise)
  api.answer(native.saveDraft, ({ draft, previous }) => {
    if (previous !== saved.revision) return { reason: 'busy' }
    saved = draft
    return { value: true }
  })
  const cwd = 'Projekt'
  const { wrapper } = mountWithApp(NativeChat, { props: { ...props, cwd }, api, attach: true })
  useEnvironmentStore().environment = { name: cwd, path: cwd }
  await flushPromises()
  const field = wrapper.get<HTMLTextAreaElement>('form textarea')
  await choose({ wrapper, field })
  await field.setValue('Los')
  expect(wrapper.get<HTMLButtonElement>('form .send').element.disabled).toBe(false)
  await field.trigger('keydown', { key: 'Enter' })
  await flushPromises()
  expect(start).toHaveBeenCalledExactlyOnceWith({
    sessionId,
    commandId: expect.any(String),
    prompt: 'Los',
    options: { model: 'm', profile: 'read-only', effort: null },
    references: [reference]
  })
  expect(wrapper.get<HTMLButtonElement>('form .send').element.disabled).toBe(true)
  const { commandId } = start.mock.calls[0]![0]
  await vi.advanceTimersByTimeAsync(180)
  expect(saved).toMatchObject({ text: 'Los', references: [reference] })
  async function confirm() {
    reply.resolve({ value: started(commandId, 'Los', [reference]) })
    await flushPromises()
    expect(wrapper.get<HTMLButtonElement>('form .interrupt').element.disabled).toBe(false)
    expect(start).toHaveBeenCalledOnce()
  }
  return { wrapper, field, api, confirm }
}

async function reconnect({ api, wrapper }: Awaited<ReturnType<typeof submittedWithReference>>) {
  api.emitFor('native.resynced', sessionId, { sessionId, disconnected: true })
  await flushPromises()
  const retry = wrapper.get<HTMLButtonElement>('.notice[role="alert"] button')
  expect(retry.element.disabled).toBe(false)
  await retry.trigger('click')
  await flushPromises()
  expect(api.native.snapshot).toHaveBeenCalledTimes(2)
  expect(wrapper.find('.notice[role="alert"]').exists()).toBe(false)
}

it.each(['ohne', 'mit'])(
  'behält die direkt erneut im Picker gewählte Datei %s Wiederverbindung',
  async (connection) => {
    const chat = await submittedWithReference({ kind: 'file', entry: projectFile }, (composer) =>
      chooseFile(composer, '@A', '')
    )
    if (connection === 'mit') await reconnect(chat)
    expect(chat.api.native.files).toHaveBeenCalledExactlyOnceWith(sessionId)
    expectReference(chat.wrapper, 'A.txt')
    await chooseFile(chat, 'Weiter @A', 'Weiter ')
    expectReference(chat.wrapper, 'A.txt')
    await chat.confirm()
    expect(chat.field.element.value).toBe('Weiter ')
    expectReference(chat.wrapper, 'A.txt')
  }
)

it.each(['ohne', 'mit'])('behält das direkt erneut gewählte Bild %s Wiederverbindung', async (connection) => {
  const chat = await submittedWithReference({ kind: 'glance' }, chooseGlance)
  if (connection === 'mit') await reconnect(chat)
  expectReference(chat.wrapper, 'Bild')
  expect(chat.field.element.disabled || chat.field.element.readOnly).toBe(false)
  await chat.field.setValue('Weiter')
  await chooseGlance(chat)
  expectReference(chat.wrapper, 'Bild')
  await chat.confirm()
  expect(chat.field.element.value).toBe('Weiter')
  expectReference(chat.wrapper, 'Bild')
})

it('behält nach Wiederverbindung eine erneut aus dem Dateibaum gewählte Datei', async () => {
  const chat = await submittedWithReference({ kind: 'file', entry: projectFile }, (composer) =>
    chooseFile(composer, '@A', '')
  )
  await reconnect(chat)
  await chat.field.setValue('Weiter')
  expectReference(chat.wrapper, 'A.txt')
  const data = new DataTransfer()
  useDragStore().marks.startFileDrag(data, '@A.txt', 'A.txt')
  await chat.field.trigger('drop', { dataTransfer: data })
  expectReference(chat.wrapper, 'A.txt')
  await chat.confirm()
  expect(chat.field.element.value).toBe('Weiter')
  expectReference(chat.wrapper, 'A.txt')
})

it('erneuert bei 49 Verweisen nur die ausdrückliche Wahl am bisherigen Platz', () => {
  const references: NativeDraft['references'] = Array.from({ length: 49 }, (_, n) => ({
    entry: entryPath(`Datei-${n}.txt`),
    kind: 'file' as const
  }))
  const before = [...references]
  const serialized = JSON.stringify(references)
  const choice = { kind: 'file', entry: entryPath('Datei-17.txt') } as const
  expect(addReference(references, choice)).toBe(true)
  expect(references[17]).toBe(before[17])
  expect(addReference(references, choice, 'reselect')).toBe(true)
  expect(references[17]).not.toBe(before[17])
  expect(references[16]).toBe(before[16])
  expect(references[18]).toBe(before[18])
  expect(addReference(references, { kind: 'glance' }, 'reselect')).toBe(false)
  expect(JSON.stringify(references)).toBe(serialized)
})
