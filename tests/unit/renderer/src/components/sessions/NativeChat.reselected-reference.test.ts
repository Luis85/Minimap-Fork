/** Erneut gewählte Verweise gehören nach einer späten Startbestätigung zur nächsten Eingabe. */
import { flushPromises, type DOMWrapper, type VueWrapper } from '@vue/test-utils'
import { parse } from 'valibot'
import { afterEach, expect, it, onTestFinished, vi } from 'vitest'
import NativeChat from '@src/renderer/src/components/sessions/NativeChat.vue'
import { addReference } from '@src/renderer/src/sessions/native-references'
import { useDragStore } from '@src/renderer/src/stores/drag'
import { useEnvironmentStore } from '@src/renderer/src/stores/environment'
import { absolutePath, entryPath } from '@src/shared/brands'
import { conversation, native, type NativeDraft } from '@src/shared/contract/native'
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
  choose: (chat: ReferenceComposer & { api: ReturnType<typeof fakeApi> }) => Promise<void>,
  state = initial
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
  api.answer(native.snapshot, () => ({ value: { ...state, draft: saved } }))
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
  await choose({ wrapper, field, api })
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
    const accepted = started(commandId, 'Los', [reference])
    const offset = state.snapshot.sequence
    const history = accepted.history.map((turn) => ({
      ...turn,
      events: turn.events.map((event) => ({ ...event, sequence: event.sequence + offset }))
    }))
    reply.resolve({
      value: {
        snapshot: {
          ...accepted.snapshot,
          sequence: accepted.snapshot.sequence + offset,
          lastRun: state.snapshot.lastRun
        },
        history: [...state.history, ...history]
      }
    })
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

const reviewLine = {
  kind: 'review-line',
  entry: entryPath('a.ts'),
  sequence: 2,
  version: 'v1',
  line: 2,
  side: 'source',
  text: 'zwei'
} satisfies NativeDraft['references'][number]

const reviewCwd = absolutePath('/repo')
const previousConfig = { cwd: reviewCwd, model: 'm', profile: 'read-only', effort: null }
const previousRun = { sessionId, runId: 'earlier-run' }
const observedFile = {
  ...previousRun,
  kind: 'tool',
  sequence: reviewLine.sequence,
  tool: {
    action: 'file',
    actionId: 'read',
    provenance: 'observed',
    target: reviewLine.entry,
    status: 'completed'
  }
}
const reviewedConversation = parse(conversation, {
  snapshot: {
    ...initial.snapshot,
    sequence: 3,
    lastRun: { runId: previousRun.runId, config: previousConfig, result: { kind: 'completed' } }
  },
  history: [
    {
      commandId: 'earlier',
      prompt: 'Datei prüfen',
      events: [
        { ...previousRun, kind: 'started', sequence: 1, config: previousConfig },
        observedFile,
        { ...previousRun, kind: 'completed', sequence: 3 }
      ]
    }
  ]
})

async function chooseReviewLine(wrapper: VueWrapper) {
  const activity = wrapper.get<HTMLDetailsElement>('.history details')
  const summary = activity.get('summary')
  expect(summary.text()).toContain('a.ts')
  if (!activity.element.open) await summary.trigger('click')
  expect(activity.element.open).toBe(true)
  const open = activity.get<HTMLButtonElement>('button.button:not(.open-path)')
  expect(open.text()).toBe('Datei prüfen')
  expect(open.isVisible()).toBe(true)
  expect(open.element.disabled).toBe(false)
  await open.trigger('click')
  await flushPromises()
  expect(wrapper.get('.review strong').text()).toBe('a.ts')
  expect(wrapper.get('.review').text()).toContain('v1')
  const line = wrapper.get<HTMLInputElement>('.review input[type="number"]')
  expect(line.element.disabled || line.element.readOnly).toBe(false)
  await line.setValue('2')
  const take = wrapper.get<HTMLButtonElement>('.review button.reference')
  expect(take.element.disabled).toBe(false)
  await take.trigger('click')
  await flushPromises()
  expect(wrapper.find('.review').exists()).toBe(false)
}

function submittedReviewLine() {
  return submittedWithReference(
    reviewLine,
    async ({ api, wrapper }) => {
      api.answer(native.review, () => ({
        value: {
          entry: reviewLine.entry,
          cwd: reviewCwd,
          source: 'eins\nzwei',
          version: reviewLine.version,
          state: 'text',
          base: null,
          diff: null,
          patch: null,
          partial: false
        }
      }))
      await chooseReviewLine(wrapper)
    },
    reviewedConversation
  )
}

it('entfernt die bestätigte Prüfzeile, wenn nur neuer Text eingegeben wurde', async () => {
  const chat = await submittedReviewLine()
  await reconnect(chat)
  expectReference(chat.wrapper, 'Quelltext · a.ts:2')
  await chat.field.setValue('Weiter')
  await chat.confirm()
  expect(chat.field.element.value).toBe('Weiter')
  expect(chat.wrapper.find('form .attached').exists()).toBe(false)
})

it.each(['ohne', 'mit'])('behält die direkt erneut gewählte Prüfzeile %s Wiederverbindung', async (connection) => {
  const chat = await submittedReviewLine()
  if (connection === 'mit') await reconnect(chat)
  expectReference(chat.wrapper, 'Quelltext · a.ts:2')
  expect(chat.field.element.disabled || chat.field.element.readOnly).toBe(false)
  await chat.field.setValue('Weiter')
  await chooseReviewLine(chat.wrapper)
  const reviewRequest = { sessionId, sequence: reviewLine.sequence }
  expect(chat.api.native.review.mock.calls).toEqual([[reviewRequest], [reviewRequest]])
  expectReference(chat.wrapper, 'Quelltext · a.ts:2')
  await chat.confirm()
  expect(chat.field.element.value).toBe('Weiter')
  expectReference(chat.wrapper, 'Quelltext · a.ts:2')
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
