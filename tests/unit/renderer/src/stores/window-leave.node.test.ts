/**
 * Der eine Empfänger von `app.leaveRequested` (oberflaechen-architektur/23): Fenster schließen und Beenden fragen jede
 * Ansicht mit `leave`, die alten Anmeldungen und die offenen Dateien, und erst alle Antworten zusammen lassen es zu.
 */
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import { fakeApi } from '@tests/unit/api-module'
import type { FakeApi } from '@tests/unit/fake-api'
import { draftView, fileView, settle } from '../frame/leave-probe.testutil'
import type { EditGuard } from '@src/renderer/src/explorer/edit-guard'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import { useLeaveGuardsStore } from '@src/renderer/src/stores/leave-guards'
import { usePluginRegisterStore } from '@src/renderer/src/stores/plugin-register'
import { useViewStore } from '@src/renderer/src/stores/view'
import { MAX_STORED_PANES } from '@src/shared/contract/stored-layout'

const page = (kind: string) => ({ type: 'page' as const, kind: kind as never })

let api: FakeApi
let view: ReturnType<typeof useViewStore>
let editing: ReturnType<typeof useEditingStore>
let a: ReturnType<typeof draftView>
let b: ReturnType<typeof draftView>
let probe: ReturnType<typeof fileView>
beforeEach(() => {
  api = fakeApi()
  api.app.checkingLeave.mockImplementation(() => undefined as never)
  api.app.answerLeave.mockImplementation(() => undefined as never)
  setActivePinia(createPinia())
  view = useViewStore()
  editing = useEditingStore()
  a = draftView('probe.a')
  b = draftView('probe.b')
  probe = fileView('probe.files', '.probe')
  const views = [a.view, b.view, probe.view]
  usePluginRegisterStore().connectViews(() => [{ id: 'probe', slots: {} as never, capabilities: {}, views }])
  const scope = effectScope()
  scope.run(() => editing.follow())
  return () => scope.stop()
})

/** Eine offene Datei mit Änderungen; „Verwerfen“ hätte die Sicherung `r1` zu nennen. */
async function openFile(path = 'a.md') {
  await view.navigate({ type: 'show', content: { kind: 'file', path } })
  const guard = {
    path,
    name: path,
    isDirty: () => true,
    canAutoSave: () => false,
    save: vi.fn(async () => true),
    autoSave: vi.fn(async () => false),
    snapshot: () => undefined,
    discardDraft: vi.fn(),
    draftRevision: async () => 'r1'
  } satisfies EditGuard
  editing.register(view.panes[0]!.id, guard)
  return guard
}

const answers = () => api.app.answerLeave.mock.calls.map(([answer]) => answer)
async function request(id = 1): Promise<void> {
  api.emit('app.leaveRequested', id)
  await settle()
}
async function choose(choice: 'save' | 'discard' | 'cancel'): Promise<void> {
  expect(editing.asking).toBeDefined()
  editing.asking!.resolve(choice)
  await settle()
}

describe('Wer das Fenster offen hält', () => {
  it('alte Anmeldung, Ansicht und offene Datei: Jede hält es offen, jede wird einmal gefragt', async () => {
    const guard = await openFile()
    await view.navigate({ type: 'open-tab', content: { kind: 'file', path: 'x.probe' } })
    probe.write({ path: 'x.probe' })
    const old = vi.fn(async () => true)
    editing.addLeaveCheck(old)

    probe.respond = async () => 'stay'
    await request(1)
    expect(answers()).toEqual([{ requestId: 1, allowed: false }])
    expect([probe.calls.length, old.mock.calls.length, editing.asking]).toEqual([1, 0, undefined])

    probe.respond = async (contents) => contents.map(probe.discard)
    old.mockResolvedValueOnce(false)
    await request(2)
    expect(answers()[1]).toEqual({ requestId: 2, allowed: false })
    expect(editing.asking).toBeUndefined()

    await request(3)
    await choose('cancel')
    expect(answers()[2]).toEqual({ requestId: 3, allowed: false })
    expect(probe.has({ path: 'x.probe' })).toBe(true)

    await request(4)
    await choose('save')
    expect(answers()[3]).toEqual({ requestId: 4, allowed: true })
    expect([probe.calls.length, old.mock.calls.length, guard.save.mock.calls.length]).toEqual([4, 3, 1])
  })

  it('auch eine Ansicht ohne offenen Inhalt wird gefragt und hält es offen', async () => {
    b.respond = async () => 'stay'
    await request()
    expect(b.calls).toEqual([{ contents: [], why: { kind: 'window' } }])
    expect(answers()).toEqual([{ requestId: 1, allowed: false }])
  })

  it.each(['werfen', 'zurückweisen'])('ein Fehler in `leave` (%s) zählt als Nein', async (how) => {
    const report = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    a.respond = () => {
      if (how === 'werfen') throw new Error('kaputt')
      return Promise.reject(new Error('kaputt'))
    }
    await request()
    expect(answers()).toEqual([{ requestId: 1, allowed: false }])
    report.mockRestore()
  })

  it('für das Feld einer Ansicht mit `leave` fragen Datei und Wächter nicht noch einmal', async () => {
    const guard = await openFile('x.probe')
    const old = vi.fn(async () => false)
    useLeaveGuardsStore().registerLeaveGuard(view.panes[0]!.id, old, () => true)
    probe.write({ path: 'x.probe' })
    await request()
    expect(editing.asking).toBeUndefined()
    expect(answers()).toEqual([{ requestId: 1, allowed: true }])
    expect([probe.calls.length, old.mock.calls.length, guard.save.mock.calls.length]).toEqual([1, 0, 0])
  })

  it('scheitert ein Speichern, bleibt es offen, und nichts ist verworfen', async () => {
    await view.navigate(page('probe.a'))
    a.write()
    a.respond = async (contents) => contents.map(a.discard)
    b.respond = async () => [{ save: async () => false }]
    await request()
    expect(answers()).toEqual([{ requestId: 1, allowed: false }])
    expect(a.has()).toBe(true)
  })

  it('für `app.leaveRequested` ist genau ein Empfänger angemeldet', () => {
    useLeaveGuardsStore()
    expect(api.listeners('app.leaveRequested')).toBe(1)
  })
})

describe('Was an den Hauptprozess geht', () => {
  it('die Sicherungen der Ansichten und der verworfenen Dateien zusammen, höchstens so viele wie der Vertrag nimmt', async () => {
    const guard = await openFile()
    a.respond = async () => [{ drafts: [{ path: 'geparkt.md', revision: 'g1' }] }]
    await request()
    await choose('discard')
    expect(answers()).toEqual([
      {
        requestId: 1,
        allowed: true,
        drafts: [
          { path: 'geparkt.md', revision: 'g1' },
          { path: 'a.md', revision: 'r1' }
        ]
      }
    ])
    expect(guard.discardDraft).not.toHaveBeenCalled()

    const many = Array.from({ length: MAX_STORED_PANES + 5 }, (_, at) => ({ path: `${at}.md`, revision: '1' }))
    a.respond = async () => [{ drafts: many }]
    await request(2)
    await choose('save')
    expect((answers()[1] as { drafts: unknown[] }).drafts).toHaveLength(MAX_STORED_PANES)
  })

  it('eine stehende Rückfrage meldet sich mit `checkingLeave`', async () => {
    const reply = a.held()
    await request(5)
    expect(api.app.checkingLeave).not.toHaveBeenCalled()
    a.hold().asking()
    expect(api.app.checkingLeave).toHaveBeenCalledWith({ requestId: 5 })
    reply([])
    await settle()
    expect(answers()).toEqual([{ requestId: 5, allowed: true }])
  })

  it('eine Eingabe vor der Zustimmung ergibt ein Nein, eine danach nimmt sie zurück', async () => {
    const guard = await openFile()
    await request(1)
    a.hold().revoke()
    await choose('save')
    expect(answers()).toEqual([{ requestId: 1, allowed: false }])
    expect(guard.save).not.toHaveBeenCalled()

    await request(2)
    await choose('discard')
    expect(answers()[1]).toMatchObject({ requestId: 2, allowed: true })
    a.hold().revoke()
    expect(answers()[2]).toEqual({ requestId: 2, allowed: false })
  })

  it('ein Inhalt, der erst während der Frage ungespeichert wird, hält es offen', async () => {
    await view.navigate(page('probe.a'))
    const reply = b.held()
    await request()
    a.write()
    reply([])
    await settle()
    expect(answers()).toEqual([{ requestId: 1, allowed: false }])
  })
})

describe('Mehrere Fragen zugleich', () => {
  it('fragt der Hauptprozess zweimal, gibt es eine Rückfrage und für beide dieselbe Antwort', async () => {
    const reply = a.held()
    await request(1)
    a.hold().asking()
    await request(2)
    expect(a.calls).toHaveLength(1)
    expect(api.app.checkingLeave.mock.calls.map(([call]) => call)).toEqual([{ requestId: 1 }, { requestId: 2 }])
    reply([])
    await settle()
    expect(answers()).toEqual([
      { requestId: 1, allowed: true },
      { requestId: 2, allowed: true }
    ])
    a.hold().revoke()
    expect(answers().slice(2)).toEqual([
      { requestId: 1, allowed: false },
      { requestId: 2, allowed: false }
    ])
  })

  it('steht schon die Rückfrage eines Wechsels, wartet das Fenster auf sie und sagt es sofort', async () => {
    await view.navigate(page('probe.a'))
    a.write()
    const reply = a.held()
    const going = view.navigate(page('archive'))
    await settle()
    await request(9)
    expect(api.app.checkingLeave).toHaveBeenCalledWith({ requestId: 9 })
    expect(a.calls).toHaveLength(1)
    a.respond = async () => []
    reply([a.discard({})])
    expect(await going).toBe(true)
    await settle()
    expect(answers()).toEqual([{ requestId: 9, allowed: true }])
    expect(a.calls.map(({ contents, why }) => [contents.length, why.kind])).toEqual([
      [1, 'replace'],
      [0, 'window']
    ])
  })
})
