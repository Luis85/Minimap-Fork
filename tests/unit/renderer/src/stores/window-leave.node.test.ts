/**
 * Der eine Empfänger von `app.leaveRequested` (oberflaechen-architektur/23): Fenster schließen und Beenden fragen jede
 * Ansicht mit `leave`, die alten Anmeldungen und die offenen Dateien, und erst alle Antworten zusammen lassen es zu.
 */
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import { fakeApi } from '@tests/unit/api-module'
import type { FakeApi } from '@tests/unit/fake-api'
import { draftView, fileView, settle, slowSave, typedFile } from '../frame/leave-probe.testutil'
import type { EditGuard } from '@src/renderer/src/explorer/edit-guard'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import { useLeaveGuardsStore } from '@src/renderer/src/stores/leave-guards'
import { usePluginRegisterStore } from '@src/renderer/src/stores/plugin-register'
import { useWorkContextDraftsStore } from '@src/renderer/src/stores/work-context-drafts'
import { useViewStore } from '@src/renderer/src/stores/view'
import { useViewTabsStore } from '@src/renderer/src/stores/view-tabs'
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
    editing.addLeaveCheck(old, () => true)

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

describe('Ohne Ansicht mit `leave`, wie heute', () => {
  beforeEach(() => usePluginRegisterStore().connectViews(() => []))

  it('nimmt eine alte Anmeldung ihre Zustimmung zurück, solange eine Datei sichert, bleibt es offen', async () => {
    const guard = await openFile()
    const slow = slowSave(() => undefined)
    guard.save.mockImplementation(slow.decision.save)
    let revoke = (): void => undefined
    editing.addLeaveCheck(
      async (take) => ((revoke = take), true),
      () => true,
      'revokes'
    )
    await request()
    await choose('save')
    revoke()
    expect(answers()).toEqual([])
    slow.done()
    await settle()
    expect(answers()).toEqual([{ requestId: 1, allowed: false }])
  })

  it.each(['werfen', 'zurückweisen'])('ein Fehler in einer alten Anmeldung (%s) zählt als Nein', async (how) => {
    await openFile()
    const failing = (): Promise<boolean> => {
      if (how === 'werfen') throw new Error('kaputt')
      return Promise.reject(new Error('kaputt'))
    }
    editing.addLeaveCheck(failing, () => true, 'revokes')
    await request()
    expect(answers()).toEqual([{ requestId: 1, allowed: false }])
    expect(editing.asking).toBeUndefined()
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
  it('meldet den Widerruf der jüngsten Zustimmung einmal an die Bereiche des Fensters', async () => {
    const stays = vi.fn()
    editing.onStay(stays)
    await request(1)
    const previous = a.hold()
    const reply = a.held()
    await request(2)
    await request(3)
    reply([])
    await settle()
    expect(answers()).toEqual([1, 2, 3].map((requestId) => ({ requestId, allowed: true })))
    previous.revoke()
    expect(stays).not.toHaveBeenCalled()
    a.hold().revoke()
    a.hold().revoke()
    expect(stays).toHaveBeenCalledTimes(1)
    expect(answers().slice(-2)).toEqual([
      { requestId: 2, allowed: false },
      { requestId: 3, allowed: false }
    ])
  })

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
    a.hold().asking()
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

describe('Wer nach der Antwort weiterarbeitet', () => {
  /** `x.probe` ungespeichert, daneben die offene Datei `a.md`; das Sichern der Ansicht wartet auf den Test. */
  async function saving(text = '') {
    const typed = typedFile('a.md', text)
    await view.navigate([
      { type: 'show', content: { kind: 'file', path: 'a.md' } },
      { type: 'split', edge: 'right', content: { kind: 'file', path: 'x.probe' } }
    ])
    editing.register(view.panes[0]!.id, typed.guard)
    probe.write({ path: 'x.probe' })
    const slow = slowSave(() => probe.discard({ path: 'x.probe' }).finish!())
    probe.respond = async () => [slow.decision]
    return { typed, done: async () => (slow.done(), settle()) }
  }

  it.each(['vor', 'nach'] as const)(
    'erst während des Sicherns angemeldet, Eingabe %s dem Ja des Fensters',
    async (when) => {
      const file = typedFile('a.md', 'Entwurf')
      const slow = slowSave(() => (file.disk = file.text))
      editing.register('p1', { ...file.guard, save: slow.decision.save })
      await request()
      await choose('save')
      expect(answers()).toEqual([])
      const drafts = useWorkContextDraftsStore()
      const change = () => drafts.rename('7d444840-9dc0-41e8-a0e4-6c3b2b4b6f11', 1, 'Geändert')
      if (when === 'vor') change()
      slow.done()
      await settle()
      if (when === 'nach') {
        expect(answers()).toEqual([{ requestId: 1, allowed: true }])
        change()
      }
      expect(answers().at(-1)).toEqual({ requestId: 1, allowed: false })
    }
  )

  it('eine Datei, die erst beim Sichern einer Ansicht geändert wird, hält das Fenster offen', async () => {
    const { typed, done } = await saving()
    await request()
    typed.text = 'neu getippt'
    await done()
    expect(answers()).toEqual([{ requestId: 1, allowed: false }])
  })

  it('„Verwerfen“ gilt dem Text, zu dem gefragt wurde: Weitertippen hält es offen, sonst fällt die Sicherung weg', async () => {
    const { typed, done } = await saving('alt')
    await request(1)
    await choose('discard')
    typed.text = 'alt und neu'
    await done()
    expect(answers()).toEqual([{ requestId: 1, allowed: false }])

    probe.write({ path: 'x.probe' })
    await request(2)
    await choose('discard')
    await done()
    expect(answers()[1]).toEqual({ requestId: 2, allowed: true, drafts: [{ path: 'a.md', revision: 'r1' }] })
  })

  it('auch solange die Sicherung zum Verworfenen noch geschrieben wird', async () => {
    const typed = typedFile('a.md', 'alt')
    let written = (_revision: string): void => undefined
    typed.guard.draftRevision = () => new Promise((resolve) => (written = resolve))
    await view.navigate({ type: 'show', content: { kind: 'file', path: 'a.md' } })
    editing.register(view.panes[0]!.id, typed.guard)
    await request()
    await choose('discard')
    typed.text = 'alt und neu'
    written('r1')
    await settle()
    expect(answers()).toEqual([{ requestId: 1, allowed: false }])
  })

  it('„Speichern“ sichert die genannte Datei auch, wenn ihr Feld inzwischen eine andere hält', async () => {
    const { typed, done } = await saving('alt')
    await request()
    await choose('save')
    editing.register(view.panes[0]!.id, typedFile('b.md').guard)
    await done()
    expect(answers()).toEqual([{ requestId: 1, allowed: true }])
    expect(typed.disk).toBe('alt')
  })

  it('eine alte Anmeldung ohne Auskunft wird nach dem Sichern einer Ansicht noch einmal gefragt', async () => {
    const { done } = await saving()
    let clean = true
    const old = vi.fn(async () => clean)
    editing.addLeaveCheck(old, () => true)
    await request(1)
    clean = false
    await done()
    expect(answers()).toEqual([{ requestId: 1, allowed: false }])
    expect(old).toHaveBeenCalledTimes(2)
  })

  it('was während dieser zweiten Frage dazukommt, hält das Fenster auch offen', async () => {
    const { done } = await saving()
    let answer = (_allowed: boolean): void => undefined
    const old = vi.fn(async () => true)
    editing.addLeaveCheck(old, () => true)
    await request()
    old.mockImplementation(() => new Promise((resolve) => (answer = resolve)))
    await done()
    expect(answers()).toEqual([])
    b.write()
    await view.navigate({ type: 'open-tab', view: { kind: 'probe.b' } as never })
    answer(true)
    await settle()
    expect(answers()).toEqual([{ requestId: 1, allowed: false }])
  })

  it('eine mit Auskunft nur einmal: Verworfenes bleibt verworfen, eine neue Eingabe hält es offen', async () => {
    const { done } = await saving()
    let text = 'verworfen'
    const old = vi.fn(async () => true)
    const revoking = vi.fn(async () => true)
    editing.addLeaveCheck(
      old,
      () => !!text,
      () => (text ? [['entwurf', { state: text }]] : [])
    )
    editing.addLeaveCheck(revoking, () => true, 'revokes')
    await request(1)
    await done()
    expect(answers()).toEqual([{ requestId: 1, allowed: true }])
    expect([old.mock.calls.length, revoking.mock.calls.length]).toEqual([1, 1])

    probe.write({ path: 'x.probe' })
    await request(2)
    text = 'weitergeschrieben'
    await done()
    expect(answers()[1]).toEqual({ requestId: 2, allowed: false })
  })

  it('ein Feld mit Wächter, das beim Sichern ungespeichert wird, hält es offen', async () => {
    const { done } = await saving()
    let dirty = false
    useLeaveGuardsStore().registerLeaveGuard(
      view.panes[0]!.id,
      async () => true,
      () => dirty
    )
    await request()
    dirty = true
    await done()
    expect(answers()).toEqual([{ requestId: 1, allowed: false }])
  })
})

describe('Ein Ablauf davor hängt', () => {
  it('ohne stehende Rückfrage meldet das Fenster keine: Sonst fragte das System nie', async () => {
    await view.navigate(page('probe.a'))
    a.write()
    a.held()
    void view.navigate(page('archive'))
    await settle()
    await request(7)
    expect(api.app.checkingLeave).not.toHaveBeenCalled()
    a.hold().asking()
    a.hold().asking()
    expect(api.app.checkingLeave.mock.calls).toEqual([[{ requestId: 7 }]])
    expect(answers()).toEqual([])
  })

  it('steht dort die Frage zu einer Datei, sagt es das Fenster', async () => {
    await openFile()
    await view.navigate({ type: 'split', edge: 'right', content: { kind: 'file', path: 'x.probe' } })
    probe.write({ path: 'x.probe' })
    const reply = probe.held()
    void useViewTabsStore().closeTab(useViewTabsStore().frontTab!.id)
    await settle()
    await request(8)
    expect(api.app.checkingLeave).not.toHaveBeenCalled()
    reply([probe.discard({ path: 'x.probe' })])
    await settle()
    expect(editing.asking).toBeDefined()
    expect(api.app.checkingLeave.mock.calls).toEqual([[{ requestId: 8 }]])
  })
})
