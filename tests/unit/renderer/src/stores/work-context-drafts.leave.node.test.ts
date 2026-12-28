/**
 * Ein Fenster schließt, während ein anderes denselben Entwurf offen hat (native-agent-sessions/105), bis zum echten Bestand:
 * Was es zeigt, steht danach in einer Zeile oder im bestätigten Inhalt, und Bestätigtes entsteht nicht noch einmal.
 */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { contract } from '@src/shared/contract'
import type { WorkContextDraftState } from '@src/shared/work-contexts/entries'
import { LEAVE_SAVE_MS } from '@src/renderer/src/stores/work-context-drafts'
import { fakeApi } from '../../../api-module'
import { added, close, endPage, openWindow, saved, twoWindows } from './work-context-drafts.windows.testutil'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

const { workContexts } = contract

it('verwarf ein anderes Fenster die gemeinsame Zeile, steht der gezeigte Text nach dem Schließen wieder da', async () => {
  const { id, first, second, adopt, texts } = await twoWindows()
  first.change(id, 1, added('eins'))
  await saved()
  first.change(id, 1, added('zwei'))
  await saved()
  // Es zeigt beides; nach dem Verwerfen gibt es die Zeile nicht mehr.
  await adopt(second)
  await second.discard(id)
  expect(await texts()).toEqual([])
  expect(first.unsaved).toEqual([])
  await close(first)
  expect(await texts()).toEqual([['eins', 'zwei']])
})

it('ebenso, wenn es den Text aus einer veralteten Liste übernahm', async () => {
  const { id, first, second, texts } = await twoWindows()
  first.change(id, 1, added('eins'))
  await saved()
  const [row] = (await second.loadStored(id)) ?? []
  await first.discard(id)
  expect(await second.adopt(id, row!.id)).toBe(true)
  await close(second)
  expect(await texts()).toEqual([['eins']])
})

it('bestätigte es ein anderes Fenster, entsteht der Entwurf nicht noch einmal', async () => {
  const { id, first, second, adopt, texts, entries } = await twoWindows()
  first.change(id, 1, added('eins'))
  await saved()
  await adopt(second)
  await first.commit(id)
  await close(second)
  expect(await entries()).toEqual(['eins'])
  expect(await texts()).toEqual([])
})

it('überschrieb es ein anderes Fenster, bleiben beide Fassungen; steht alles darin, nur die neuere', async () => {
  const { id, first, second, adopt, texts } = await twoWindows()
  const one = added('eins')
  first.change(id, 1, one)
  await saved()
  await adopt(second)
  second.change(id, 1, added('zwei'))
  await saved()
  await close(first)
  expect(await texts()).toEqual([['eins', 'zwei']])
  const third = openWindow()
  await adopt(third)
  second.change(id, 1, { kind: 'edit', id: one.entry.id, text: 'eins, anders' })
  await saved()
  await close(third)
  expect((await texts()).map((row) => row.toSorted())).toEqual([
    ['eins, anders', 'zwei'],
    ['eins', 'zwei']
  ])
})

it('lässt sich nicht nachsehen, wird im Zweifel noch einmal gesichert', async () => {
  const { id, api, first, second, adopt, texts } = await twoWindows()
  first.change(id, 1, added('eins'))
  await saved()
  await adopt(second)
  await second.discard(id)
  api.answer(workContexts.drafts, () => ({ reason: 'storage' }))
  await close(first)
  expect(await texts()).toEqual([['eins']])
})

it('endet die Seite ohne Rückfrage, geht auch Gesichertes noch einmal hinaus', async () => {
  const world = await twoWindows()
  const { id, api, first, texts } = world
  first.change(id, 1, added('eins'))
  await saved()
  await endPage(world, first)
  // Löschte ein anderes Fenster die Zeile, weist der Bestand das ab, und niemand hört es: Grenze, siehe Ticket 105.
  expect(api.workContexts.saveDraft).toHaveBeenCalledOnce()
  expect(await texts()).toEqual([['eins']])
})

it('was vor dem Schließen gesichert war, geht nicht noch einmal hinaus, außer das Fenster blieb dann doch offen', async () => {
  const world = await twoWindows()
  const { id, api, first } = world
  first.change(id, 1, added('eins'))
  await saved()
  expect(await first.confirmLeave()).toBe(true)
  await vi.advanceTimersByTimeAsync(LEAVE_SAVE_MS - 1)
  await endPage(world, first)
  expect(api.workContexts.saveDraft).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(1)
  await endPage(world, first)
  expect(api.workContexts.saveDraft).toHaveBeenCalledOnce()
})

it('was während des Sicherns an einem anderen Stand getippt wird, ist danach auch gesichert', async () => {
  const drafts = openWindow()
  const [slow, other] = [crypto.randomUUID(), crypto.randomUUID()]
  const kept: string[] = []
  const rows = new Map<string, WorkContextDraftState>()
  let finish = () => {}
  fakeApi().answer(workContexts.drafts, ({ id }) => ({ value: rows.has(id) ? [rows.get(id)!] : [] }))
  fakeApi().answer(workContexts.saveDraft, ({ id, draft: { known: _known, ...draft } }) => {
    const reply = { value: { ...draft, saved: kept.push(id) } }
    rows.set(id, reply.value)
    return id === slow ? new Promise((resolve) => (finish = () => resolve(reply))) : reply
  })
  drafts.change(slow, 1, added('A'))
  const leaving = drafts.confirmLeave()
  await vi.advanceTimersByTimeAsync(0)
  drafts.change(other, 1, added('B'))
  finish()
  expect(await leaving).toBe(true)
  expect(kept).toEqual([slow, other])
  expect(drafts.unsaved).toEqual([])
})

it('eine Liste von vor der Bestätigung zeigt das Bestätigte danach nicht wieder', async () => {
  const { id, api, first } = await twoWindows()
  first.change(id, 1, added('eins'))
  await saved()
  const [row] = (await first.loadStored(id)) ?? []
  let arrive = () => {}
  let asked = 0
  api.answer(workContexts.drafts, () =>
    ++asked === 1 ? new Promise((resolve) => (arrive = () => resolve({ value: [row!] }))) : { value: [] }
  )
  const loading = first.loadStored(id)
  await vi.advanceTimersByTimeAsync(0)
  await first.commit(id)
  arrive()
  expect(await loading).toEqual([])
  expect(first.storedDrafts[id]).toEqual([])
})
