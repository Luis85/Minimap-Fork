/**
 * Was von einem Entwurf übrig bliebe (native-agent-sessions/118), bis zum echten Bestand: Nach einer Bestätigung taucht nichts
 * Bestätigtes wieder als Entwurf auf, und nach einem abgebrochenen Schließen gilt „Verwerfen“ nicht weiter.
 */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { contract } from '@src/shared/contract'
import type { EditGuard } from '@src/renderer/src/explorer/edit-guard'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import { LEAVE_SAVE_MS } from '@src/renderer/src/stores/work-context-drafts'
import { added, delaySave, endPage, openWindow, saved, twoWindows } from './work-context-drafts.windows.testutil'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

const { workContexts } = contract

/** „eins“ ist getippt und geschrieben, die Antwort darauf fehlt noch; dann bestätigt der Nutzer. */
async function confirmedBesideSave() {
  const world = await twoWindows()
  world.first.change(world.id, 1, added('eins'))
  const arrive = delaySave(world)
  await saved()
  const done = world.first.commit(world.id)
  return { ...world, arrive, done }
}

it('antwortet das Sichern erst nach der Bestätigung, verschwindet seine Zeile trotzdem', async () => {
  const { id, first, texts, entries, arrive, done } = await confirmedBesideSave()
  await vi.advanceTimersByTimeAsync(LEAVE_SAVE_MS)
  expect(await done).toBeDefined()
  await arrive()
  expect(await entries()).toEqual(['eins'])
  expect(await texts()).toEqual([])
  expect(await first.restore(id)).toBeUndefined()
})

it('schrieb ein anderes Fenster diese Zeile weiter, bleibt dessen Fassung', async () => {
  const { id, second, adopt, texts, arrive, done } = await confirmedBesideSave()
  await adopt(second)
  second.change(id, 1, added('zwei'))
  await vi.advanceTimersByTimeAsync(LEAVE_SAVE_MS)
  await done
  await arrive()
  expect(await texts()).toEqual([['eins', 'zwei']])
})

it('öffnete der Nutzer die Zeile vor der späten Antwort neu, bleibt sie', async () => {
  const { id, first, adopt, texts, arrive, done } = await confirmedBesideSave()
  await vi.advanceTimersByTimeAsync(LEAVE_SAVE_MS)
  await done
  await adopt(first)
  await arrive()
  expect(first.drafts[id]).toBeDefined()
  expect(await texts()).toEqual([['eins']])
})

it.each([true, false])(
  'hin und zurück getippt nach offenem Ausgang, bleibt nach dem Abgleich keine Zeile (auch das Zurück gesichert: %s)',
  async (isBackSaved) => {
    const { id, api, confirm, first, texts, entries } = await twoWindows()
    const one = added('eins')
    first.change(id, 1, one)
    await saved()
    api.answer(workContexts.update, async (request) => {
      await confirm(request)
      return { reason: 'storage' }
    })
    expect(await first.commit(id)).toBeUndefined()
    await saved()
    api.answer(workContexts.update, confirm)
    first.change(id, 1, { kind: 'edit', id: one.entry.id, text: 'x' })
    await saved()
    first.change(id, 1, { kind: 'edit', id: one.entry.id, text: 'eins' })
    if (isBackSaved) await saved()
    expect(await first.commit(id)).toBeDefined()
    await vi.advanceTimersByTimeAsync(0)
    expect(first.drafts[id]).toBeUndefined()
    expect(await entries()).toEqual(['eins'])
    expect(await texts()).toEqual([])
  }
)

/** Beim Schließen scheitert das Sichern von „getippt“, und der Nutzer verwirft den Entwurf. */
async function discardedWhileLeaving(isDirty: boolean) {
  const world = await twoWindows()
  const { id, api, save } = world
  const drafts = openWindow()
  const editing = useEditingStore()
  const stop = editing.follow()
  const file = {
    path: 'a.md',
    name: 'a.md',
    isDirty: () => isDirty,
    canAutoSave: () => false,
    snapshot: () => undefined
  }
  editing.register('p1', file as Partial<EditGuard> as EditGuard)
  drafts.change(id, 1, added('getippt'))
  api.answer(workContexts.saveDraft, () => ({ reason: 'storage' }))
  api.emit('app.leaveRequested', 7)
  await vi.waitFor(() => expect(editing.asking).toBeDefined())
  editing.asking!.resolve('discard')
  await vi.advanceTimersByTimeAsync(0)
  api.answer(workContexts.saveDraft, save)
  return { ...world, drafts, editing, stop }
}

it('bricht der Nutzer das Schließen bei der Datei ab, gilt sein „Verwerfen“ für den Entwurf nicht weiter', async () => {
  const world = await discardedWhileLeaving(true)
  const { api, drafts, editing, texts } = world
  expect(editing.asking).toBeDefined()
  editing.asking!.resolve('cancel')
  await vi.advanceTimersByTimeAsync(0)
  expect(api.app.answerLeave).toHaveBeenLastCalledWith({ requestId: 7, allowed: false })
  await endPage(world, drafts)
  expect(await texts()).toEqual([['getippt']])
})

it('widerruft Tippen an einem anderen Stand die Zustimmung, gilt es ebenso wenig; sonst schon', async () => {
  for (const isRevoked of [true, false]) {
    const world = await discardedWhileLeaving(false)
    const { api, drafts, texts } = world
    expect(api.app.answerLeave).toHaveBeenLastCalledWith({ requestId: 7, allowed: true })
    if (isRevoked) drafts.change(crypto.randomUUID(), 1, added('anderer'))
    await endPage(world, drafts)
    // Die Fake-API kennt nur einen Stand; auch der andere landet dort.
    expect((await texts()).flat().includes('getippt')).toBe(isRevoked)
  }
})
