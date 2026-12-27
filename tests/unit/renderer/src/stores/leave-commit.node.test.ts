/** Die letzte Prüfung vor dem Wirken einer Antwort darf bei keinem Wechsel entfallen (oberflaechen-architektur/23). */
import { beforeEach, it, expect, vi } from 'vitest'
import { effectScope } from 'vue'
import { deferred } from '@tests/support/deferred'
import { fakeApi } from '@tests/unit/api-module'
import { leaveWindow, file } from '@tests/unit/renderer/src/stores/view.leave.testutil'
import { settle } from '@tests/unit/renderer/src/frame/leave-probe.testutil'
import { single } from '@src/renderer/src/frame/layout'
import { leave, type GuardDecision } from '@src/renderer/src/frame/leaving'

let api: ReturnType<typeof fakeApi>
let w: ReturnType<typeof leaveWindow>
beforeEach(() => {
  api = fakeApi()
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
