/** Seitenwächter mit und ohne aufgeschobene Wahl beim Abschalten einer Erweiterung. */
import { beforeEach, expect, it, vi } from 'vitest'
import { deferred } from '@tests/support/deferred'
import type { GuardDecision } from '@src/renderer/src/frame/leaving'
import { answersTo } from '@src/renderer/src/frame/leave-answers'
import { guard, openPage, w } from './page-answer.testutil'

beforeEach(openPage)

const prepare = () => w.guards.preparePageOff({ kind: 'grid' })

it('fragt nacheinander zum jeweils aktuellen Stand und merkt sich die Wirkung in dieser Reihenfolge', async () => {
  const first = guard()
  const finish = vi.fn()
  const ask = vi.fn(async () => ({ finish }))
  let state = 'alt'
  w.guards.guardPage(
    () => undefined,
    () => ({ state }),
    ask
  )
  const pending = prepare()
  expect(ask).not.toHaveBeenCalled()
  state = 'vor der eigenen Frage'
  first.yes()
  const answers = await pending
  expect(ask).toHaveBeenCalledExactlyOnceWith({ kind: 'grid' })
  expect(answers?.map(({ of }) => of?.[0]?.[1].state)).toEqual(['alt', state])
  expect(answersTo(answers ?? [], w.guards.pageUnsaved())).toBe(true)
  expect(finish).not.toHaveBeenCalled()
  state = 'danach'
  expect(answers?.[0]?.holds?.()).toBe(true)
  expect(answers?.[1]?.holds?.()).toBe(false)
  expect(answersTo(answers ?? [], w.guards.pageUnsaved())).toBe(false)
})

it('erkennt die vom alten Wächter still nachgesicherte Fassung', async () => {
  let state = 'alt'
  w.guards.guardPage(
    async (_next, keeps) => {
      state = 'erneut gesichert'
      keeps({ state })
      return true
    },
    () => ({ state })
  )
  const answers = await prepare()
  expect(answersTo(answers ?? [], w.guards.pageUnsaved())).toBe(true)
  state = 'weitergeschrieben'
  expect(answers?.[0]?.holds?.()).toBe(false)
})

it('bricht beim Austausch während der Frage ab und fragt keinen weiteren Wächter', async () => {
  const answer = deferred<GuardDecision>()
  const ask = () => undefined
  const install = () =>
    w.guards.guardPage(
      ask,
      () => true,
      () => answer.promise
    )
  const off = install()
  const next = guard()
  next.yes()
  const pending = prepare()
  install()
  off()
  answer.resolve({ finish: vi.fn() })
  expect(await pending).toBeUndefined()
  expect(next.ask).not.toHaveBeenCalled()
})

it('überträgt ein Ja auch bei gleicher Quelle und Fassung nicht auf eine neue Anmeldung', async () => {
  const ask = () => undefined
  const protects = () => ({ source: 'Plan', state: 'gleich' })
  const save = vi.fn(async () => true)
  const install = () => w.guards.guardPage(ask, protects, async () => ({ save }))
  install()
  const answers = await prepare()
  install()
  expect(answersTo(answers ?? [], w.guards.pageUnsaved())).toBe(false)
  expect(await answers?.[0]?.save?.()).toBe(false)
  expect(save).not.toHaveBeenCalled()
})

it.each(['sofort', 'später'])('wertet einen Fehler als Abbruch, auch wenn er %s auftritt', async (when) => {
  const report = vi.spyOn(console, 'error').mockImplementation(() => undefined)
  try {
    const error = new Error('Rückfrage fehlgeschlagen')
    w.guards.guardPage(
      () => undefined,
      () => true,
      () => {
        if (when === 'sofort') throw error
        return Promise.reject(error)
      }
    )
    const pending = prepare()
    expect(pending).toBeDefined()
    expect(await pending).toBeUndefined()
    expect(report).toHaveBeenCalledWith(expect.any(String), error)
  } finally {
    report.mockRestore()
  }
})
