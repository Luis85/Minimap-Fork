/** Eine Zustimmung über mehrere Fenster darf erst wirken, wenn alle Antworten und alle Sicherungen vorliegen. */
import { deferred } from '@tests/support/deferred'
import { expect, it, vi } from 'vitest'
import { prepareLeaving, type GuardDecision } from '@src/renderer/src/frame/leaving'

async function ask(save: () => Promise<boolean>) {
  const state = { draft: 'alt', allowed: true }
  const finish = vi.fn()
  const act = vi.fn()
  const fail = vi.fn()
  const of = () => [['Text', { state: state.draft }]] as const
  const older = async (): Promise<GuardDecision[]> => [{ of: of(), finish }, { save }]
  const pending = await prepareLeaving({
    questions: () => [],
    hold: { revoke: vi.fn(), asking: vi.fn() },
    unsaved: of,
    older,
    current: () => state.allowed,
    fail,
    act
  })
  if (!pending) throw new Error('Zustimmung fehlt')
  return { pending, state, finish, act, fail }
}

it('trennt Frage, Sichern und Verwerfen und lässt jeden Schritt nur einmal zu', async () => {
  const wait = deferred<boolean>()
  const save = vi.fn(() => wait.promise)
  const { pending, finish, act } = await ask(save)
  expect(save).not.toHaveBeenCalled()
  expect(pending.finish()).toBe(false)
  const first = pending.save()
  expect(await pending.save()).toBe(false)
  expect(pending.ready()).toBe(false)
  expect(pending.finish()).toBe(false)
  wait.resolve(true)
  expect(await first).toBe(true)
  expect(save).toHaveBeenCalledOnce()
  expect(finish).not.toHaveBeenCalled()
  expect(act).not.toHaveBeenCalled()
  expect(pending.ready()).toBe(true)
  expect(pending.finish()).toBe(true)
  expect(finish).toHaveBeenCalledBefore(act)
  expect(pending.finish()).toBe(false)
  expect(await pending.save()).toBe(false)
  expect(finish).toHaveBeenCalledOnce()
  expect(act).toHaveBeenCalledOnce()
})

it.each(['Eingabe', 'Widerruf'])('verwirft nach dem Sichern bei einer späteren Änderung nichts (%s)', async (what) => {
  const { pending, state, finish, act } = await ask(async () => true)
  expect(await pending.save()).toBe(true)
  if (what === 'Eingabe') state.draft = 'neu'
  else state.allowed = false
  expect(pending.ready()).toBe(false)
  expect(pending.finish()).toBe(false)
  expect(finish).not.toHaveBeenCalled()
  expect(act).not.toHaveBeenCalled()
})

it.each(['Ablehnung', 'Fehler'])('lässt nach gescheitertem Sichern alles offen (%s)', async (what) => {
  const { pending, finish, fail, act } = await ask(async () => {
    if (what === 'Fehler') throw new Error('Schreiben')
    return false
  })
  expect(await pending.save()).toBe(false)
  expect(fail).toHaveBeenCalledTimes(what === 'Fehler' ? 1 : 0)
  expect(pending.ready()).toBe(false)
  expect(pending.finish()).toBe(false)
  expect(finish).not.toHaveBeenCalled()
  expect(act).not.toHaveBeenCalled()
})
