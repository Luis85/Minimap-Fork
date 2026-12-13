import { flushPromises } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import * as v from 'valibot'
import { mountWithApp } from '@tests/unit/mount'
import { conversation } from '@src/shared/contract/native'
import { createPromptSnapshot } from '@src/renderer/src/preview/review-prompt'
import ReviewHandoff from '@src/renderer/src/components/preview/ReviewHandoff.vue'
import NativeChat from '@src/renderer/src/components/sessions/NativeChat.vue'
import { useNativeChatStore } from '@src/renderer/src/stores/native-chat'
import { useSessionsStore } from '@src/renderer/src/stores/sessions'
import { useTerminalsStore } from '@src/renderer/src/stores/terminals'

const path = 'Plan.md'
const prompt = 'Bitte prüfen'
const source = 'Plan'
const id = '91dcaaad-82ac-45e8-b56b-f049aa624aa4'
const note = { id, path, status: 'open', kind: 'question', body: 'Warum?' } as const
const item = { note, version: 'v2' }
const base = {
  sessionId: '0b2bcfa8-161a-4896-ae95-df56a14b722f',
  providerId: 'codex',
  accountId: 'local',
  threadId: 'thread',
  sequence: 4,
  lastRun: null,
  phase: 'free'
}
const initial = v.parse(conversation, { snapshot: base, history: [] })
const sessionId = initial.snapshot.sessionId
const config = { cwd: '/repo', model: 'm', effort: null, profile: 'read-only' }
const session = {
  id: sessionId,
  kind: 'native',
  providerId: 'codex',
  title: 'Ziel',
  status: 'free',
  cwd: '/repo',
  lastActivity: 0,
  archived: false
} as const

async function setup(question = false) {
  const snapshot = await createPromptSnapshot(path, source, question ? [] : [item])
  const { wrapper, pinia, api } = mountWithApp(ReviewHandoff, { props: { snapshot, prompt, stale: false } })
  const show = vi.spyOn(useTerminalsStore(pinia), 'openSession').mockResolvedValue()
  const draft = useNativeChatStore(pinia).draftFor(sessionId)
  useSessionsStore(pinia).sessions = [session]
  api.native.overview.mockResolvedValue({ revision: 1, sessions: [session] })
  api.native.connection.mockResolvedValue({ state: 'ready', subscription: true, accountId: initial.snapshot.accountId })
  api.native.list.mockResolvedValue({ value: [initial.snapshot] })
  api.native.snapshot.mockResolvedValue({ value: initial })
  api.native.open.mockResolvedValue({ value: initial })
  api.native.capabilities.mockResolvedValue({
    value: {
      models: [{ id: 'm', efforts: [], defaultEffort: null }],
      profiles: ['read-only'],
      features: { stream: 'confirmed' },
      version: '1'
    }
  })
  const history = api.preview.markdownHistory
  history.mockResolvedValue({ entries: [] })
  api.preview.reviewNotes.mockResolvedValue({ notes: [item], invalid: 0 })
  api.preview.reviewCurrent.mockResolvedValue(true)
  api.native.start.mockImplementation(async ({ prompt, commandId }) => {
    const run = { runId: 'run', config }
    const event = { ...run, kind: 'started', sequence: 5, sessionId }
    return {
      value: v.parse(conversation, {
        snapshot: { ...base, ...run, phase: 'active', sequence: 5, pending: [] },
        history: [{ commandId, prompt, events: [event] }]
      })
    }
  })
  async function prepare(target = 'native:' + sessionId) {
    await wrapper.get('select').setValue(target)
    const button = wrapper.get('.handoff-submit')
    await Promise.all([button.trigger('click'), button.trigger('click')])
    await flushPromises()
  }
  async function chat() {
    const view = mountWithApp(NativeChat, { props: { sessionId, title: 'Codex' }, api, pinia })
    await flushPromises()
    const enter = () => view.wrapper.get('textarea').trigger('keydown', { key: 'Enter' })
    const send = async () => {
      await Promise.all([enter(), enter()])
      await flushPromises()
    }
    return { view: view.wrapper, send }
  }
  return { wrapper, pinia, api, draft, show, history, prepare, chat }
}

it.each(['native:new', 'native:' + sessionId])(
  'bereitet %s nur als Entwurf vor und merkt erst die bestätigte Sendung',
  async (target) => {
    const { api, draft, show, history, prepare, chat } = await setup()
    await prepare(target)
    expect(show).toHaveBeenCalledExactlyOnceWith(session)
    expect(api.native.open).toHaveBeenCalledTimes(target === 'native:new' ? 1 : 0)
    expect(api.native.start).not.toHaveBeenCalled()
    expect(api.newSession.start).not.toHaveBeenCalled()
    expect(draft.text).toBe(prompt)
    expect(history).toHaveBeenCalledTimes(1)
    const { view, send } = await chat()
    await view.get('textarea').setValue('Bearbeitet')
    await send()
    expect(api.native.start).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        prompt: 'Bearbeitet',
        expectedSequence: 4,
        options: expect.objectContaining({ profile: 'read-only' })
      })
    )
    expect(history).toHaveBeenLastCalledWith({
      action: 'checkpoint',
      kind: 'handoff',
      path,
      text: source,
      notes: [{ id, version: 'v2' }],
      expected: null
    })
    expect(history).toHaveBeenCalledTimes(2)
    expect(draft.text).toBe('')
    view.unmount()
  }
)

it.each(['text', 'quote', 'attachments', 'references', 'collision', 'queue', 'planning'])(
  'schützt vorhandenen Entwurf mit %s',
  async (part) => {
    const { draft, prepare, show } = await setup()
    if (part === 'planning') draft.planning = true
    if (part === 'text') draft.text = 'Mein Auftrag'
    if (part === 'quote') draft.quote = 'Zitat'
    if (part === 'attachments') draft.attachments.push(new File(['A'], 'A.txt'))
    if (part === 'references') draft.references.push({ kind: 'quote', text: 'Dokument' })
    if (part === 'collision') draft.collisions.push(new File(['A'], 'A.txt'))
    if (part === 'queue')
      draft.queue.items.push({
        id: 'later',
        text: 'Später',
        quote: '',
        attachments: [],
        references: [],
        options: { model: 'm', profile: 'read-only', effort: null }
      })
    const previous = JSON.stringify(draft)
    await prepare()
    expect(show).not.toHaveBeenCalled()
    expect(JSON.stringify(draft)).toBe(previous)
  }
)

it('schützt den gespeicherten Entwurf eines noch nicht geöffneten Chats', async () => {
  const { draft, api, prepare, show } = await setup()
  api.native.overview.mockResolvedValue({ revision: 2, sessions: [{ ...session, hasNativeDraft: true }] })
  await prepare()
  expect(show).not.toHaveBeenCalled()
  expect(draft.text).toBe('')
  expect(api.native.start).not.toHaveBeenCalled()
})

it('beachtet eine inzwischen fehlende Session und schreibt keinen Entwurf', async () => {
  const { draft, api, prepare, show } = await setup()
  api.native.list.mockResolvedValue({ value: [] })
  await prepare()
  expect(show).not.toHaveBeenCalled()
  expect(draft.text).toBe('')
})

it.each(['note', 'document', 'run', 'provider', 'error', 'unclear'])(
  'verhindert einen falschen Prüfstand bei %s',
  async (cause) => {
    const { api, prepare, chat, draft, history } = await setup()
    await prepare()
    if (cause === 'document') api.preview.reviewCurrent.mockResolvedValue(false)
    if (cause === 'note') api.preview.reviewNotes.mockResolvedValue({ notes: [], invalid: 0 })
    if (cause === 'run')
      api.native.snapshot.mockResolvedValue({
        value: v.parse(conversation, { snapshot: { ...base, sequence: 7 }, history: [] })
      })
    if (cause === 'provider')
      api.native.snapshot.mockResolvedValue({
        value: v.parse(conversation, { snapshot: { ...base, providerId: 'claude' }, history: [] })
      })
    if (cause === 'error') api.native.start.mockResolvedValue({ reason: 'busy' })
    if (cause === 'unclear') api.native.start.mockResolvedValue({ reason: 'unclear' })
    const { view, send } = await chat()
    await send()
    if (cause === 'unclear') await send()
    expect(api.native.start).toHaveBeenCalledTimes(['error', 'unclear'].includes(cause) ? 1 : 0)
    expect(history).toHaveBeenCalledTimes(1)
    expect(draft.text).toBe(prompt)
    view.unmount()
  }
)

it('lässt beim Verwerfen eines Entwurfs die Session und den Prüfstand unangetastet', async () => {
  const { api, prepare, chat, draft, history } = await setup()
  await prepare()
  const { view } = await chat()
  await view.get('.discard-handoff').trigger('click')
  expect(draft.text).toBe('')
  expect(api.native.start).not.toHaveBeenCalled()
  expect(history).toHaveBeenCalledTimes(1)
  view.unmount()
})

it('ersetzt mit einer Absatzfrage keinen Prüfstand', async () => {
  const { api, prepare, chat, history } = await setup(true)
  await prepare()
  const { view, send } = await chat()
  await send()
  expect(api.native.start).toHaveBeenCalledOnce()
  expect(history).not.toHaveBeenCalled()
  view.unmount()
})

it('schreibt bei Konto- oder Ordnerwechsel keinen Entwurf', async () => {
  const { draft, api, prepare, show } = await setup()
  api.native.connection.mockResolvedValueOnce({
    state: 'sign-in-required',
    subscription: false,
    reason: 'wrong-account'
  })
  await prepare()
  expect(show).not.toHaveBeenCalled()
  api.native.overview.mockResolvedValue({ revision: 2, sessions: [{ ...session, worktree: '/anderes-projekt' }] })
  await prepare()
  expect(show).not.toHaveBeenCalled()
  expect(draft.text).toBe('')
})

it('lässt beim Abbruch vor der Verbindungsprüfung den Anbieter unberührt', async () => {
  const { wrapper, api, prepare } = await setup()
  api.native.connection.mockImplementationOnce(async () => {
    wrapper.unmount()
    return { state: 'ready', subscription: true, accountId: initial.snapshot.accountId } as const
  })
  await prepare('native:new')
  expect(api.native.open).not.toHaveBeenCalled()
  expect(api.native.start).not.toHaveBeenCalled()
})

it('wertet eine Antwort ohne bestätigten Lauf als unklar und sendet nicht erneut', async () => {
  const { api, prepare, chat, history, draft } = await setup()
  await prepare()
  api.native.start.mockResolvedValue({ value: initial })
  const { view, send } = await chat()
  await send()
  await send()
  expect(api.native.start).toHaveBeenCalledTimes(1)
  expect(history).toHaveBeenCalledTimes(1)
  expect(draft.text).toBe(prompt)
  view.unmount()
})

it('behält eine neue Eingabe während der Prüfung bei und versendet keine alte Fassung', async () => {
  const { api, prepare, chat, draft } = await setup()
  await prepare()
  api.preview.reviewCurrent.mockImplementationOnce(async () => {
    draft.text = 'Neu'
    return true
  })
  const { view, send } = await chat()
  await send()
  expect(api.native.start).not.toHaveBeenCalled()
  expect(draft.text).toBe('Neu')
  view.unmount()
})

it('behält Nur-Lesen trotz früherer Freigaben bei veraltetem Dokument bei', async () => {
  const { api, prepare, chat, draft } = await setup()
  const lastRun = { runId: 'old', config: { ...config, profile: 'approval' }, result: { kind: 'completed' } }
  api.native.snapshot.mockResolvedValue({
    value: v.parse(conversation, { snapshot: { ...base, lastRun }, history: [] })
  })
  await prepare()
  const { view, send } = await chat()
  expect(draft.options?.profile).toBe('read-only')
  api.preview.reviewCurrent.mockResolvedValue(false)
  await send()
  expect(api.native.start).not.toHaveBeenCalled()
  expect(draft.options?.profile).toBe('read-only')
  view.unmount()
})

it.each(['quote', 'reference', 'file', 'collision', 'model', 'effort', 'profile'])(
  'hält den Auftrag bei Änderung von %s während der Prüfung zurück',
  async (part) => {
    const { api, prepare, chat, draft, history } = await setup()
    await prepare()
    const { view, send } = await chat()
    draft.quote = 'Zitat'
    draft.references.push({ kind: 'attachment', name: 'Plan.md' })
    draft.attachments.push(new File(['A'], 'Plan.md'))
    draft.options!.profile = 'approval'
    api.preview.reviewCurrent.mockImplementationOnce(async () => {
      if (part === 'quote') draft.quote = ''
      if (part === 'reference') draft.references.pop()
      if (part === 'collision') draft.collisions.push(new File(['B'], 'Plan.md'))
      if (part === 'file') draft.attachments[0] = new File(['B'], 'Plan.md')
      if (part === 'model') draft.options!.model = 'anders'
      if (part === 'effort') draft.options!.effort = 'high'
      if (part === 'profile') draft.options!.profile = 'read-only'
      return true
    })
    await send()
    expect(api.native.start).not.toHaveBeenCalled()
    expect(draft.review?.state).toBe('ready')
    expect(draft.options?.profile).toBe(part === 'profile' ? 'read-only' : 'approval')
    expect(history).toHaveBeenCalledTimes(1)
    view.unmount()
  }
)

it('verwendet beim Einlesen der Anhänge keine vorübergehend gewählten Freigaben', async () => {
  const { api, prepare, chat, draft } = await setup()
  await prepare()
  const { view, send } = await chat()
  const file = new File(['A'], 'Plan.md')
  draft.references.push({ kind: 'attachment', name: file.name })
  draft.attachments.push(file)
  vi.spyOn(file, 'arrayBuffer').mockImplementationOnce(async () => {
    draft.options!.profile = 'approval'
    return new Uint8Array([65]).buffer
  })
  api.preview.reviewCurrent.mockImplementationOnce(async () => {
    draft.options!.profile = 'read-only'
    return true
  })
  await send()
  expect(api.native.start).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      options: expect.objectContaining({ profile: 'read-only' }),
      attachments: [{ name: file.name, text: 'A' }]
    })
  )
  view.unmount()
})

it('bietet unter den nativen Chats nur Codex für die Übergabe an', async () => {
  const { wrapper, pinia } = await setup()
  const target = 'option[value="native:' + sessionId + '"]'
  expect(wrapper.find(target).exists()).toBe(true)
  useSessionsStore(pinia).sessions = [{ ...session, providerId: 'claude' }]
  await flushPromises()
  expect(wrapper.find(target).exists()).toBe(false)
})

it('sendet den Review ohne entfernte Bezüge und ohne automatischen Folgeauftrag', async () => {
  const { draft, api, prepare, chat } = await setup()
  await prepare()
  const { view, send } = await chat()
  draft.references.push({ kind: 'quote', text: 'Zusätzlicher Bezug' })
  await flushPromises()
  await view.get('.remove-reference').trigger('click')
  await send()
  expect(api.native.start).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ expectedSequence: 4, references: [] })
  )
  expect(api.native.start.mock.calls[0]?.[0]).not.toHaveProperty('after')
  expect(draft.references).toEqual([])
  view.unmount()
})
