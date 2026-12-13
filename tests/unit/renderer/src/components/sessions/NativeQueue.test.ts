import { flushPromises } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import { parse } from 'valibot'
import { mountWithApp } from '@tests/unit/mount'
import NativeChat from '@src/renderer/src/components/sessions/NativeChat.vue'
import { useNativeChatStore } from '@src/renderer/src/stores/native-chat'
import { conversation, type NativeDraft } from '@src/shared/contract/native'
import { nativeEvent } from '@src/shared/sessions/native-session'

const sessionId = '338c78d8-15cd-4ce0-95ad-c5cf05580c77'
const config = { cwd: '/repo', model: 'test', profile: 'read-only', effort: null }
function running(runId: string, sequence: number, commandId: string) {
  return parse(conversation, {
    snapshot: {
      sessionId,
      phase: 'active',
      providerId: 'fake',
      accountId: 'user',
      threadId: 'thread',
      sequence,
      runId,
      config,
      pending: [],
      lastRun: null
    },
    history: [{ commandId, prompt: 'Auftrag', events: [{ sessionId, kind: 'started', runId, sequence, config }] }]
  })
}
const first = running('a', 1, 'start')
let mounted: { unmount(): void } | undefined
afterEach(() => {
  mounted?.unmount()
  mounted = undefined
})

async function setup() {
  const start = vi.fn(async ({ commandId }: Pick<NativeDraft, 'commandId'>) => ({ value: running('b', 3, commandId) }))
  const { wrapper, api } = mountWithApp(NativeChat, {
    props: { sessionId: first.snapshot.sessionId, title: 'Test' },
    api: {
      native: {
        snapshot: vi.fn().mockResolvedValue({ value: first }),
        capabilities: vi.fn().mockResolvedValue({
          value: {
            version: '1',
            profiles: ['read-only'],
            features: { stream: 'confirmed' },
            models: [{ id: 'test', defaultEffort: null, efforts: [] }]
          }
        }),
        replay: vi
          .fn()
          .mockResolvedValue({ value: { events: [{ sessionId, runId: 'a', kind: 'completed', sequence: 2 }] } }),
        start
      }
    }
  })
  mounted = wrapper
  await flushPromises()
  const draft = useNativeChatStore().draftFor(first.snapshot.sessionId)
  async function add(text: string) {
    await wrapper.get('form textarea').setValue(text)
    await wrapper.get('.enqueue').trigger('click')
  }
  function emit(kind: string, fields: object = {}) {
    api.emitFor(
      'native.updated',
      sessionId,
      parse(nativeEvent, { sessionId, runId: 'a', sequence: 2, kind, ...fields })
    )
  }
  return { wrapper, api, add, emit, start, draft }
}

it('sendet die Folgeaufträge nach jedem bestätigten Abschluss genau einmal und behält den neuen Entwurf', async () => {
  const { draft, add, emit, start } = await setup()
  draft.quote = 'Zitat'
  draft.pins.push({ kind: 'skill', id: 'pin' })
  draft.references.push({ kind: 'skill', id: 'test' }, { kind: 'attachment', name: 'test.txt' })
  draft.attachments.push(new File(['Text'], 'test.txt'))
  await add('/test Zuerst')
  await add('Danach')
  draft.text = 'Später'
  draft.options = { model: 'anderes', profile: 'approval', effort: null }
  expect(start).not.toHaveBeenCalled()
  emit('completed')
  emit('completed')
  await vi.waitFor(() => expect(start).toHaveBeenCalledOnce())
  await flushPromises()
  expect(start.mock.calls[0]?.[0]).toMatchObject({
    prompt: '/test Zuerst',
    after: { runId: 'a', sequence: 2 },
    options: { model: 'test', profile: 'read-only' },
    attachments: [{ name: 'test.txt', text: 'Text' }],
    references: [
      { kind: 'skill', id: 'test' },
      { kind: 'attachment', name: 'test.txt' },
      { kind: 'quote', text: 'Zitat' }
    ]
  })
  emit('completed', { runId: 'b', sequence: 4 })
  await flushPromises()
  expect(start).toHaveBeenCalledTimes(2)
  expect(start.mock.calls[1]?.[0]).toMatchObject({
    prompt: 'Danach',
    references: [],
    after: { runId: 'b', sequence: 4 }
  })
  expect(draft).toMatchObject({
    text: 'Später',
    pins: [{ kind: 'skill', id: 'pin' }],
    options: { model: 'anderes' },
    queue: { items: [] }
  })
})

it.each([
  ['interrupted', {}],
  ['failed', { reason: 'failed', reusable: true }],
  ['requested', { request: { requestId: 'q', actionId: 'x', subject: 'Prüfung', kind: 'command' } }],
  ['tool', { tool: { action: 'command', actionId: 'x', provenance: 'provider', status: 'failed' } }]
] as const)('pausiert bei %s und behält die Nachricht', async (kind, fields) => {
  const { add, emit, draft, start } = await setup()
  await add('Warten')
  emit(kind, fields)
  await flushPromises()
  expect(draft.queue).toMatchObject({ waiting: null, items: [{ text: 'Warten' }] })
  expect(start).not.toHaveBeenCalled()
})

it.each(['unknown', 'interrupted', 'declined', 'skipped'])(
  'sendet nach Werkzeugstatus %s trotz Abschluss nichts',
  async (status) => {
    const { add, emit, draft, start } = await setup()
    await add('Später')
    emit('tool', { tool: { action: 'command', actionId: 'x', provenance: 'provider', status } })
    emit('completed', { sequence: 3 })
    await flushPromises()
    expect(start).not.toHaveBeenCalled()
    expect(draft.queue).toMatchObject({ waiting: null, items: [{ text: 'Später' }] })
  }
)

it('sendet bei einem nachgeholten Abschluss oder Verbindungsverlust nichts', async () => {
  const { add, api, emit, start, draft } = await setup()
  await add('Später')
  emit('completed', { sequence: 3 })
  await flushPromises()
  api.emitFor('native.updated', sessionId, parse(nativeEvent, { sessionId, sequence: 3, kind: 'connection-lost' }))
  await flushPromises()
  expect(start).not.toHaveBeenCalled()
  expect(draft.queue.waiting).toBeNull()
})

it('erlaubt nach unklarem Start nur einen ausdrücklichen neuen Auftrag, auch nach einer Änderung', async () => {
  const { wrapper, emit, add, start } = await setup()
  start.mockImplementationOnce(vi.fn().mockResolvedValue({ reason: 'unclear' }))
  await add('Alt')
  await add('Entfernen')
  await wrapper.findAll('.queue .remove')[1]!.trigger('click')
  emit('completed')
  await flushPromises()
  expect(wrapper.get('.queue [role=alert]').text()).toContain('nicht bestätigt')
  await wrapper.get('.queue .edit').trigger('click')
  await wrapper.get('.queue textarea').setValue('Neu')
  await wrapper.get('.queue .apply').trigger('click')
  expect(start).toHaveBeenCalledOnce()
  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  expect(start.mock.calls[1]?.[0]).toMatchObject({ prompt: 'Neu' })
  expect(start.mock.calls[0]?.[0].commandId).not.toEqual(start.mock.calls[1]?.[0].commandId)
  expect(wrapper.find('.queue li').exists()).toBe(false)
})

it('reiht erweiterte Rechte nicht ein und pausiert beim Schließen des Felds', async () => {
  const { draft, wrapper, add } = await setup()
  await add('Eins')
  draft.options = { model: 'test', profile: 'workspace', effort: null }
  await wrapper.get('form textarea').setValue('Zwei')
  expect(wrapper.find('.enqueue').exists()).toBe(false)
  wrapper.unmount()
  mounted = undefined
  expect(draft.queue.waiting).toBeNull()
  expect(draft.queue.items).toHaveLength(1)
  expect(draft.text).toBe('Zwei')
})

it('hält einen Reviewentwurf bei einem Laufwechsel aus der Warteschlange und bewahrt Pins beim Verwerfen', async () => {
  const { wrapper, draft, emit, start } = await setup()
  draft.pins.push({ kind: 'skill', id: 'pin' })
  draft.text = 'Bitte prüfen'
  draft.review = {
    path: 'Plan.md',
    source: 'Text',
    version: 'v1',
    notes: [],
    expected: null,
    sequence: 0,
    state: 'ready'
  }
  await flushPromises()
  expect(wrapper.get('.review-draft').text()).toContain('Plan.md')
  expect(wrapper.find('.native-pins').exists()).toBe(true)
  expect(draft.references).toEqual([])
  expect(wrapper.find('.enqueue').exists()).toBe(false)
  await wrapper.get('form textarea').trigger('keydown', { key: 'Enter' })
  expect(draft.queue.items).toEqual([])
  emit('completed')
  await flushPromises()
  expect(start).not.toHaveBeenCalled()
  expect(draft.text).toBe('Bitte prüfen')
  await wrapper.get('.discard-handoff').trigger('click')
  expect(draft.text).toBe('')
  expect(draft.review).toBeUndefined()
  expect(draft.pins).toEqual([{ kind: 'skill', id: 'pin' }])
  expect(draft.references).toEqual([])
})
