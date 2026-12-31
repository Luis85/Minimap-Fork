import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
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
