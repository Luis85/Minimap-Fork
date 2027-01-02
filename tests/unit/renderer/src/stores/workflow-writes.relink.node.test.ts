import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeApi } from '../../../api-module'
import { feature, session, snapshot, ticket } from '@tests/unit/builders'
import { useNoticesStore } from '@src/renderer/src/stores/notices'
import { useSessionsStore } from '@src/renderer/src/stores/sessions'
import { useWorkflowStateStore } from '@src/renderer/src/stores/workflow-state'
import { useWorkflowWritesStore } from '@src/renderer/src/stores/workflow-writes'
import { sid } from '@tests/fakes/session-id'

const T01 = '.scratch/alpha/issues/01-t.md'
const T02 = '.scratch/alpha/issues/02-t.md'

let workflow: ReturnType<typeof useWorkflowStateStore>
beforeEach(() => {
  setActivePinia(createPinia())
  workflow = useWorkflowStateStore()
  workflow.snapshot = snapshot({
    features: [feature({ id: 'alpha', title: 'Alpha', path: '.scratch/alpha', sessions: ['s-2'] })],
    tickets: [
      ticket({ feature: 'alpha', number: '01', path: T01, sessions: ['alt'] }),
      ticket({ feature: 'alpha', number: '02', path: T02 })
    ]
  })
  // `s-1` hieß früher `alt` (replaces): Die Verknüpfung an #01 gilt ihr.
  useSessionsStore().sessions = [session({ id: 's-1', replaces: ['alt'] }), session({ id: 's-2' })]
  const api = fakeApi()
  api.workflow.update.mockImplementation(({ path }: { path: string }) =>
    Promise.resolve({ kind: 'saved', ticket: workflow.tickets.find((one) => one.path === path)! })
  )
  api.workflow.linkFeatureSession.mockResolvedValue({ kind: 'saved' })
  api.workflow.unlinkFeatureSession.mockResolvedValue({ kind: 'saved' })
})

const texts = (): string[] => useNoticesStore().items.map(({ text }) => text)

describe('Verknüpfung ändern (sessions/55)', () => {
  it('stellt eine Verknüpfung neben die anderen und löst keine still (remote-control/536)', async () => {
    const api = fakeApi()
    const writes = useWorkflowWritesStore()
    expect(await writes.relinkSession(sid('s-1'), { feature: 'alpha' })).toBe(true)
    expect(await writes.relinkSession(sid('s-2'), { path: T02 })).toBe(true)
    expect(api.workflow.unlinkFeatureSession).not.toHaveBeenCalled()
    expect(api.workflow.update.mock.calls.map(([{ change }]) => change.kind)).toEqual(['linkSession'])
    expect(await writes.relinkSession(sid('s-1'))).toBe(true)
    expect(workflow.tickets[0]!.sessions).toEqual(['alt'])
  })

  it('zieht nur von dem Ort um, an dem sie gezogen wurde; die übrigen bleiben (remote-control/536)', async () => {
    const api = fakeApi()
    workflow.snapshot = snapshot({
      features: workflow.features,
      tickets: [
        ticket({ feature: 'alpha', number: '01', path: T01, sessions: ['s-2'] }),
        ticket({ feature: 'alpha', number: '02', path: T02 })
      ]
    })
    expect(await useWorkflowWritesStore().relinkSession(sid('s-2'), { path: T02 }, { path: T01 })).toBe(true)
    expect(api.workflow.update.mock.calls.map(([{ path, change }]) => [path, change.kind])).toEqual([
      [T02, 'linkSession'],
      [T01, 'unlinkSession']
    ])
    expect(api.workflow.unlinkFeatureSession).not.toHaveBeenCalled()
    expect(workflow.features[0]!.sessions).toEqual(['s-2'])
  })

  it('hängt von einem Ticket ans Feature um: erst die neue, dann die alte unter allen IDs', async () => {
    const api = fakeApi()
    expect(await useWorkflowWritesStore().relinkSession(sid('s-1'), { feature: 'alpha' }, { path: T01 })).toBe(true)
    expect(api.workflow.linkFeatureSession).toHaveBeenCalledWith({ feature: 'alpha', sessionId: 's-1' })
    expect(api.workflow.update).toHaveBeenCalledWith(
      expect.objectContaining({ path: T01, change: { kind: 'unlinkSession', sessionIds: ['s-1', 'alt'] } })
    )
    expect(api.workflow.linkFeatureSession.mock.invocationCallOrder[0]!).toBeLessThan(
      api.workflow.update.mock.invocationCallOrder[0]!
    )
    expect(texts()).toContain('Die Session ist jetzt mit Alpha verknüpft.')
  })

  it('hängt vom Feature an ein Ticket um und nimmt sie sofort vom Feature', async () => {
    const api = fakeApi()
    expect(await useWorkflowWritesStore().relinkSession(sid('s-2'), { path: T02 }, { feature: 'alpha' })).toBe(true)
    expect(api.workflow.unlinkFeatureSession).toHaveBeenCalledWith({ feature: 'alpha', sessionIds: ['s-2'] })
    expect(workflow.features[0]!.sessions).toEqual([])
  })

  it('löst ohne Ziel nur die genannte Verknüpfung', async () => {
    const api = fakeApi()
    expect(await useWorkflowWritesStore().relinkSession(sid('s-1'), undefined, { path: T01 })).toBe(true)
    expect(api.workflow.linkFeatureSession).not.toHaveBeenCalled()
    expect(api.workflow.update).toHaveBeenCalledWith(
      expect.objectContaining({ path: T01, change: { kind: 'unlinkSession', sessionIds: ['s-1', 'alt'] } })
    )
    expect(texts()).toContain('Die Session ist nicht mehr mit #01 verknüpft.')
  })

  it('scheitert die neue Verknüpfung, bleibt die alte', async () => {
    const api = fakeApi()
    api.workflow.linkFeatureSession.mockResolvedValue({ kind: 'refused', reason: 'outside' })
    const writes = useWorkflowWritesStore()
    expect(await writes.relinkSession(sid('s-1'), { feature: 'alpha' }, { path: T01 })).toBe(false)
    expect(api.workflow.update).not.toHaveBeenCalled()
    // Nicht gemerkt: ein späteres Wiederholen hinge sie doppelt an.
    expect(writes.failedLinks).toEqual([])
    expect(api.workflow.rememberLink).not.toHaveBeenCalled()
    expect(texts()).toContain('Die neue Verknüpfung ließ sich nicht schreiben; die bisherige bleibt.')
  })

  it('scheitert das Lösen, sagt ein Hinweis es', async () => {
    fakeApi().workflow.unlinkFeatureSession.mockResolvedValue({ kind: 'refused', reason: 'gone' })
    expect(await useWorkflowWritesStore().relinkSession(sid('s-2'), { path: T02 }, { feature: 'alpha' })).toBe(false)
    expect(texts()).toContain('Die bisherige Verknüpfung ließ sich nicht lösen.')
  })

  it('schon dort: nichts geschrieben', async () => {
    const api = fakeApi()
    expect(await useWorkflowWritesStore().relinkSession(sid('s-2'), { feature: 'alpha' })).toBe(true)
    expect(api.workflow.linkFeatureSession).not.toHaveBeenCalled()
    expect(api.workflow.unlinkFeatureSession).not.toHaveBeenCalled()
  })
})

describe('Nur verknüpft oder an der Arbeit (remote-control/536)', () => {
  const linkChanges = () =>
    fakeApi().workflow.update.mock.calls.flatMap(([{ change }]) => (change.kind === 'linkSession' ? [change] : []))
  const onFirst = (more: object) =>
    (workflow.snapshot = snapshot({
      features: workflow.features,
      tickets: [
        ticket({ feature: 'alpha', number: '01', path: T01, ...more }),
        ticket({ feature: 'alpha', number: '02', path: T02 })
      ]
    }))

  it('verknüpft der Nutzer nur; ein Start aus dem Ticket arbeitet daran', async () => {
    const writes = useWorkflowWritesStore()
    await writes.relinkSession(sid('s-2'), { path: T02 })
    await writes.writeLink({ path: T02, stage: 'build', sessionId: sid('s-2') })
    expect(linkChanges()).toEqual([
      { kind: 'linkSession', sessionId: 's-2', stage: undefined, linked: true },
      { kind: 'linkSession', sessionId: 's-2', stage: 'build', linked: undefined }
    ])
  })

  it('nimmt beim Ziehen mit, dass die Session daran arbeitet, auch unter ihrer früheren Kennung', async () => {
    await useWorkflowWritesStore().relinkSession(sid('s-1'), { path: T02 }, { path: T01 })
    expect(linkChanges()).toEqual([{ kind: 'linkSession', sessionId: 's-1', stage: undefined, linked: undefined }])
  })

  it('zieht eine bloße Verknüpfung als bloße um', async () => {
    onFirst({ sessions: ['s-2'], onlyLinked: ['s-2'] })
    await useWorkflowWritesStore().relinkSession(sid('s-2'), { path: T02 }, { path: T01 })
    expect(linkChanges()).toMatchObject([{ linked: true }])
  })

  it('arbeitet nach dem Ziehen am neuen weiter, auch wenn die Session dort schon bloß verknüpft war', async () => {
    workflow.snapshot = snapshot({
      tickets: [
        ticket({ feature: 'alpha', number: '01', path: T01, sessions: ['s-2'] }),
        ticket({ feature: 'alpha', number: '02', path: T02, sessions: ['s-2'], onlyLinked: [sid('s-2')] })
      ]
    })
    await useWorkflowWritesStore().relinkSession(sid('s-2'), { path: T02 }, { path: T01 })
    const calls = fakeApi().workflow.update.mock.calls.map(([{ path, change }]) => [path, change])
    expect(calls).toEqual([
      [T02, { kind: 'linkSession', sessionId: 's-2', stage: undefined, linked: undefined }],
      [T01, { kind: 'unlinkSession', sessionIds: ['s-2'] }]
    ])
  })

  it('behält beim Verknüpfen von Hand, was eine wartende Startverknüpfung an diesem Ticket sagt', async () => {
    const api = fakeApi()
    const writes = useWorkflowWritesStore()
    api.workflow.update.mockResolvedValue({ kind: 'refused', reason: 'outside' })
    await writes.writeLink({ path: T02, stage: 'build', sessionId: sid('s-2') })
    await writes.relinkSession(sid('s-2'), { path: T02 })
    const start = { sessionId: 's-2', path: T02, stage: 'build' }
    expect(writes.failedLinks).toEqual([start])
    expect(api.workflow.rememberLink).toHaveBeenLastCalledWith(start)
    api.workflow.update.mockResolvedValue({ kind: 'saved', ticket: workflow.tickets[1]! })
    await writes.relinkSession(sid('s-2'), { path: T02 })
    expect(linkChanges()).toHaveLength(3)
    expect(linkChanges()[2]).toEqual({ kind: 'linkSession', sessionId: 's-2', stage: 'build', linked: undefined })
    expect(writes.failedLinks).toEqual([])
  })

  it('schreibt nichts an einem Ticket, an dem die Session schon arbeitet', async () => {
    await useWorkflowWritesStore().relinkSession(sid('s-1'), { path: T01 })
    expect(linkChanges()).toEqual([])
  })

  it('vergisst über einer zweiten Verknüpfung keine gescheiterte erste, auch nicht, dass sie daran arbeitet', async () => {
    const api = fakeApi()
    const writes = useWorkflowWritesStore()
    api.workflow.update.mockResolvedValue({ kind: 'refused', reason: 'outside' })
    await writes.writeLink({ path: T01, stage: 'build', sessionId: sid('s-2') })
    await writes.relinkSession(sid('s-2'), { path: T02 })
    const [start, byHand] = [
      { sessionId: 's-2', path: T01, stage: 'build' },
      { sessionId: 's-2', path: T02, linked: true }
    ]
    expect(writes.failedLinks).toEqual([start, byHand])
    api.workflow.update.mockResolvedValue({ kind: 'saved', ticket: workflow.tickets[1]! })
    await writes.writeLink({ path: T02, linked: true, sessionId: sid('s-2') })
    expect(writes.failedLinks).toEqual([start])
    expect(api.workflow.forgetLink).toHaveBeenCalledExactlyOnceWith({ sessionId: 's-2', path: T02 })
    // Der Hinweis gilt noch für die andere.
    expect(texts()).toContain('Die Session läuft, aber die Verknüpfung mit dem Ticket ist gescheitert.')
  })

  it('bleibt es beim Wiederholen einer gescheiterten Verknüpfung dabei', async () => {
    const api = fakeApi()
    api.workflow.update.mockResolvedValueOnce({ kind: 'refused', reason: 'outside' })
    const writes = useWorkflowWritesStore()
    await writes.relinkSession(sid('s-2'), { path: T02 })
    expect(api.workflow.rememberLink).toHaveBeenCalledWith({ sessionId: 's-2', path: T02, linked: true })
    writes.retryLink({ sessionId: sid('s-2'), path: T02 })
    await vi.waitFor(() => expect(linkChanges()).toHaveLength(2))
    expect(linkChanges()[1]).toMatchObject({ linked: true })
  })
})
