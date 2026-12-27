/** Die letzte Prüfung vor dem Wirken einer Antwort darf bei keinem Wechsel entfallen (oberflaechen-architektur/23). */
import { beforeEach, describe, it, expect, vi } from 'vitest'
import { effectScope, ref } from 'vue'
import { deferred } from '@tests/support/deferred'
import { fakeApi } from '@tests/unit/api-module'
import { leaveWindow, file } from '@tests/unit/renderer/src/stores/view.leave.testutil'
import { settle, typedFile } from '@tests/unit/renderer/src/frame/leave-probe.testutil'
import { createEditorSession } from '@src/renderer/src/composables/use-editor-session'
import { single } from '@src/renderer/src/frame/layout'
import { useSettingsStore } from '@src/renderer/src/stores/settings'
import { leave, type GuardDecision } from '@src/renderer/src/frame/leaving'

let api: ReturnType<typeof fakeApi>
let w: ReturnType<typeof leaveWindow>
beforeEach(() => {
  api = fakeApi()
  api.app.checkingLeave.mockImplementation(() => undefined as never)
  api.app.answerLeave.mockImplementation(() => undefined as never)
  w = leaveWindow()
  w.offer()
  const scope = effectScope()
  scope.run(() => w.editing.follow())
  return () => scope.stop()
})

it('Wechsel des Wächters während der Frage schützt den neuen sauberen Besitzer', async () => {
  await w.view.navigate({ type: 'workspace-tab', layout: single('p1', file('a.canvas')) })
  const id = w.view.panes[0]!.id
  const asked = deferred<GuardDecision>()
  const prepare = vi.fn(() => asked.promise)
  const save = vi.fn(async () => true)
  const finish = vi.fn()
  const onCommit = vi.fn()
  w.guards.registerLeaveGuard(
    id,
    async () => true,
    () => true,
    prepare
  )
  const changing = w.view.switchWorkspace(single('p2', file('b.canvas')), { onCommit })
  await settle()
  expect(prepare).toHaveBeenCalledOnce()
  w.guards.registerLeaveGuard(
    id,
    async () => true,
    () => false
  )
  asked.resolve({ save, finish })
  expect([await changing, save.mock.calls.length, finish.mock.calls.length, onCommit.mock.calls.length]).toEqual([
    false,
    0,
    0,
    0
  ])
})

it('Widerruf vor Wirkung ohne registrierte Ansicht verhindert auch save und finish', async () => {
  const wait = deferred<GuardDecision[]>()
  const save = vi.fn(async () => true)
  const finish = vi.fn()
  let revoke: (() => void) | undefined
  w.editing.addLeaveCheck(
    async (cancel) => {
      revoke = cancel
      return true
    },
    () => true,
    'revokes'
  )
  const next = vi.fn(() => wait.promise)
  w.editing.addLeaveCheck(next, () => true, 'revokes')
  api.emit('app.leaveRequested', 42)
  await settle()
  expect(next).toHaveBeenCalledOnce()
  expect(revoke).toBeDefined()
  revoke!()
  wait.resolve([{ save, finish }])
  await settle()
  expect(api.app.answerLeave.mock.calls).toEqual([[{ requestId: 42, allowed: false }]])
  expect([save.mock.calls.length, finish.mock.calls.length]).toEqual([0, 0])
})

it.each(['Schlussrechnung', 'Gültigkeit', 'Stand'])(
  '%s direkt nach dem Nachsichern hält den Wechsel vor der Wirkung an',
  async (kind) => {
    const saving = deferred<boolean>()
    const started = deferred<void>()
    const finish = vi.fn()
    const act = vi.fn()
    let current = true
    let stands = true
    let late = true
    let added = false
    const saved = vi.fn(() => {
      started.resolve()
      return saving.promise
    })
    const trace: string[] = []
    const changing = leave({
      questions: () => [],
      hold: { revoke: vi.fn(), asking: vi.fn() },
      older: async () => [{ finish, holds: () => stands }],
      unsaved: () => {
        trace.push(late ? 'sichert' : added ? 'neu' : 'leer')
        if (late) return [['A', { state: 'A', save: saved }]]
        return added ? [['B', { state: 'B' }]] : []
      },
      current: () => current,
      act,
      fail: vi.fn()
    })
    await started.promise
    late = false
    saving.resolve(true)
    // Nach dem letzten Blick von saveLate, vor der Fortsetzung in leave.
    queueMicrotask(() => {
      trace.push('Eingabe')
      if (kind === 'Schlussrechnung') added = true
      if (kind === 'Gültigkeit') current = false
      if (kind === 'Stand') stands = false
    })
    const allowed = await changing
    expect(trace.slice(0, 3)).toEqual(['sichert', 'leer', 'Eingabe'])
    expect([allowed, finish.mock.calls.length, act.mock.calls.length]).toEqual([false, 0, 0])
  }
)

describe('Solange ein anderes Fenster noch entscheidet', () => {
  const answers = () => api.app.answerLeave.mock.calls.map(([answer]) => answer)
  async function request(id: number) {
    api.emit('app.leaveRequested', id)
    await settle()
  }
  const yes = { requestId: 71, allowed: true }
  const no = { requestId: 71, allowed: false }

  it('der neue Feldwächter mit einer Änderung widerruft auch nach einem sauberen Vorgänger', async () => {
    const guards = w.guards
    const previous = async () => true
    const next = async () => true
    guards.registerLeaveGuard('p4', previous, () => false)
    await request(71)
    expect(answers()).toEqual([yes])
    guards.registerLeaveGuard('p4', next, () => ({ state: 'neu' }))
    guards.unregisterLeaveGuard('p4', previous)
    expect(answers()).toEqual([yes, no])
  })

  it('derselbe Stand übersteht einen Neuaufbau und bleibt danach beobachtet', async () => {
    const guards = w.guards
    const source = {}
    const draft = ref('A')
    guards.registerLeaveGuard(
      'p4',
      async () => true,
      () => ({ source, state: 'A' })
    )
    await request(71)
    guards.registerLeaveGuard(
      'p4',
      async () => true,
      () => ({ source, state: draft.value })
    )
    expect(answers()).toEqual([yes])
    draft.value = 'B'
    draft.value = 'C'
    expect(answers()).toEqual([yes, no])
  })

  it('ein erst danach angemeldeter sauberer Bereich widerruft erst bei der ersten Eingabe', async () => {
    await request(71)
    const source = {}
    const draft = ref('')
    const off = w.editing.addLeaveCheck(
      async () => true,
      () => !!draft.value,
      () => (draft.value ? [[source, { state: draft.value }]] : [])
    )
    expect(answers()).toEqual([yes])
    draft.value = 'Text'
    expect(answers()).toEqual([yes, no])
    off()
  })

  it('ein abgemeldeter Bereich kann die Antwort nicht mehr widerrufen', async () => {
    const draft = ref('')
    const off = w.editing.addLeaveCheck(
      async () => true,
      () => !!draft.value,
      () => (draft.value ? [[draft, { state: draft.value }]] : [])
    )
    await request(71)
    off()
    draft.value = 'alt'
    expect(answers()).toEqual([yes])
  })

  it('auch eine reine Dateifrage meldet sich genau einmal je wartender Kennung', async () => {
    w.editing.register('p4', typedFile('a.md', 'Entwurf').guard)
    await request(71)
    expect(w.editing.asking).toBeDefined()
    await request(72)
    expect(api.app.checkingLeave.mock.calls).toEqual([[{ requestId: 71 }], [{ requestId: 72 }]])
    w.editing.asking!.resolve('cancel')
    await settle()
    expect(answers()).toEqual([no, { requestId: 72, allowed: false }])
  })
})

describe('Ein sauberes Feld nach der Zustimmung', () => {
  it.each(['erstmals öffnen', 'unverändert wieder aufbauen', 'anderen Stand von außen laden'])(
    '%s gilt erst mit dem Tippen als Eingabe',
    async (how) => {
      const session = createEditorSession({
        path: 'c.txt',
        name: 'c.txt',
        autoSave: () => false,
        confirmOverwrite: async () => false,
        save: vi.fn(),
        show: vi.fn()
      })
      const load = (text: string) => session.model.accept({ kind: 'text', hash: 'h-' + text, text, truncated: false })
      if (how === 'anderen Stand von außen laden') load('alt')
      w.editing.register('p4', session.guard)
      api.emit('app.leaveRequested', 71)
      await settle()
      const answers = () => api.app.answerLeave.mock.calls.map(([answer]) => answer)
      const yes = { requestId: 71, allowed: true }
      expect(answers()).toEqual([yes])
      if (how === 'unverändert wieder aufbauen') session.model.restore({ base: { hash: 'h-x', text: 'x' }, draft: 'x' })
      else load('x')
      expect(answers()).toEqual([yes])
      session.input('neu')
      expect(answers()).toEqual([yes, { requestId: 71, allowed: false }])
    }
  )
})

it.each(['save', 'discard', 'cancel'] as const)(
  'die Antwort „%s“ zu B erlaubt nach einem Fehler in A keinen weiteren automatischen Versuch',
  async (choice) => {
    useSettingsStore().set('autoSave', true)
    const a = typedFile('a.md', 'eins')
    const b = typedFile('b.md', 'zwei')
    a.guard.canAutoSave = () => true
    await w.view.navigate({ type: 'workspace-tab', layout: single('p1', file('a.md')) })
    await w.view.navigate({ type: 'split', edge: 'right', content: file('b.md') })
    w.view.panes.forEach(({ id }, at) => w.editing.register(id, [a, b][at]!.guard))
    const onCommit = vi.fn()
    const change = () => w.view.switchWorkspace(single('neu', file('z.md')), { onCommit })

    const switching = change()
    await settle()
    expect(w.editing.asking?.message).toContain('b.md')
    expect(w.editing.asking?.message).not.toContain('a.md')
    // Während die Frage offen ist, hat die Automatik für A einen Schreibfehler gemeldet.
    a.guard.canAutoSave = () => false
    await w.answer(choice)
    expect(await switching).toBe(false)
    expect(onCommit).not.toHaveBeenCalled()
    expect([a.disk, b.disk, b.discarded]).toEqual(['', '', []])

    const again = change()
    await settle()
    expect(w.editing.asking?.message).toContain('a.md')
    expect(w.editing.asking?.message).toContain('b.md')
    await w.answer('save')
    expect(await again).toBe(true)
    expect(onCommit).toHaveBeenCalledOnce()
    expect([a.disk, b.disk]).toEqual(['eins', 'zwei'])
  }
)
