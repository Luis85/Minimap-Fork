/**
 * Verwerfen löscht nur die Fassung, die dieses Fenster zeigte (native-agent-sessions/118), mit zwei Fenstern bis zum echten
 * Bestand: Schrieb ein anderes Fenster dieselbe Zeile weiter, bleibt dessen Text, und dieses Fenster erfährt es.
 */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { contract } from '@src/shared/contract'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import { added, close, delaySave, endPage, openWindow, saved, twoWindows } from './work-context-drafts.windows.testutil'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

const { workContexts } = contract

/** Beide Fenster zeigen „eins“ derselben Zeile; das erste schreibt „zwei“ weiter und sichert es. */
async function writtenOn() {
  const world = await twoWindows()
  const { id, first, second, adopt } = world
  first.change(id, 1, added('eins'))
  await saved()
  await adopt(second)
  first.change(id, 1, added('zwei'))
  await saved()
  return world
}

it('schrieb ein anderes Fenster weiter, bleibt dessen neuere Fassung, und das Fenster erfährt es', async () => {
  const { id, first, second, texts } = await writtenOn()
  expect(await second.discard(id)).toBe(false)
  expect(second.drafts[id]).toBeUndefined()
  expect(await texts()).toEqual([['eins', 'zwei']])
  const shared = first.drafts[id]!.id
  expect(second.newer).toEqual([shared])
  // Zurück am Stand öffnet sie sich nicht von selbst: Der Nutzer entscheidet.
  expect(await second.restore(id)).toBeUndefined()
  // Übernommen und noch einmal verworfen, geht sie: Jetzt hat das Fenster sie gezeigt.
  expect(await second.adopt(id, shared)).toBe(true)
  expect(second.newer).toEqual([])
  expect(await second.discard(id)).toBe(true)
  expect(await texts()).toEqual([])
})

it('die neuere Fassung lässt sich ohne Übernehmen verwerfen, aber nur die aufgelistete', async () => {
  const { id, first, second, texts } = await writtenOn()
  await second.discard(id)
  const shared = first.drafts[id]!.id
  await second.loadStored(id)
  first.change(id, 1, added('drei'))
  await saved()
  expect(await second.discardStored(id, shared)).toBe(false)
  expect(await texts()).toEqual([['eins', 'zwei', 'drei']])
  expect(second.newer).toEqual([shared])
  expect(await second.discardStored(id, shared)).toBe(true)
  expect(await texts()).toEqual([])
  expect(second.newer).toEqual([])
  expect(second.storedDrafts[id]).toEqual([])
})

it('ein Entwurf, den kein anderes Fenster änderte, verschwindet, auch wenn sein Sichern noch keine Antwort hat', async () => {
  const world = await twoWindows()
  const { id, first, texts } = world
  first.change(id, 1, added('eins'))
  await saved()
  expect(await first.discard(id)).toBe(true)
  expect(await texts()).toEqual([])
  first.change(id, 1, added('zwei'))
  const arrive = delaySave(world)
  await saved()
  const done = first.discard(id)
  await arrive()
  expect(await done).toBe(true)
  expect(await texts()).toEqual([])
  expect(first.newer).toEqual([])
})

it('eine späte Antwort überträgt ihren Stand nicht auf einen inzwischen neu geöffneten Entwurf', async () => {
  const world = await twoWindows()
  const { id, first, second, adopt, texts } = world
  second.change(id, 1, added('Alt'))
  await saved()
  await adopt(first)
  const [alt] = first.storedDrafts[id]!
  first.change(id, 1, added('Zwischenstand'))
  const arrive = delaySave(world)
  await saved()
  first.change(id, 1, added('weiter'))
  const discarding = first.discard(id)
  await vi.advanceTimersByTimeAsync(0)
  // Die gelesene Liste ist noch die von vorher.
  expect(await first.adopt(id, alt!.id)).toBe(true)
  await arrive()
  await discarding
  expect(await first.discard(id)).toBe(false)
  expect(await texts()).toEqual([['Alt', 'Zwischenstand']])
})

it('beim Schließen verworfen, bleibt die neuere Fassung stehen, ohne zweite Frage', async () => {
  const { id, api, save, second, texts } = await writtenOn()
  second.change(id, 1, added('verworfen'))
  api.answer(workContexts.saveDraft, () => ({ reason: 'storage' }))
  const editing = useEditingStore()
  const leaving = second.confirmLeave()
  await vi.waitFor(() => expect(editing.asking).toBeDefined())
  editing.asking!.resolve('discard')
  expect(await leaving).toBe(true)
  api.answer(workContexts.saveDraft, save)
  second.leave()
  await vi.advanceTimersByTimeAsync(0)
  expect(editing.asking).toBeUndefined()
  expect(await texts()).toEqual([['eins', 'zwei']])
})

it('verwirft ein anderes Fenster seine ältere Fassung zwischen Nachsehen und Ende, bleibt der Text', async () => {
  const { id, first, second, texts } = await writtenOn()
  expect(await first.confirmLeave()).toBe(true)
  await second.discard(id)
  first.leave()
  await vi.advanceTimersByTimeAsync(0)
  expect(await texts()).toEqual([['eins', 'zwei']])
})

it('ebenso beim Übernehmen eines anderen Entwurfs', async () => {
  const { id, first, second, texts } = await writtenOn()
  const third = openWindow()
  third.change(id, 1, added('anderer'))
  await saved()
  await first.loadStored(id)
  expect(await first.adopt(id, third.drafts[id]!.id)).toBe(true)
  await second.discard(id)
  expect((await texts()).toSorted()).toEqual([['anderer'], ['eins', 'zwei']])
})

it.each([false, true])(
  'endet die Seite ohne Rückfrage, steht Ungesichertes auch nach fremdem Verwerfen da (Sichern unterwegs: %s)',
  async (isSaving) => {
    const world = await twoWindows()
    const { id, first, second, adopt, texts } = world
    first.change(id, 1, added('eins'))
    await saved()
    await adopt(second)
    first.change(id, 1, added('zwei'))
    await second.discard(id)
    if (isSaving) {
      delaySave(world)
      await saved()
    }
    await endPage(world, first)
    expect(await texts()).toEqual([['eins', 'zwei']])
  }
)

it('endet die Seite, während das Sichern noch läuft, entsteht der Entwurf nicht doppelt', async () => {
  const world = await twoWindows()
  world.first.change(world.id, 1, added('eins'))
  delaySave(world)
  await saved()
  await endPage(world, world.first)
  expect(await world.texts()).toEqual([['eins']])
})

it('endet sie, während die Bestätigung noch läuft, entsteht das Bestätigte nicht noch einmal als Entwurf', async () => {
  const world = await twoWindows()
  const { id, first, texts, entries } = world
  first.change(id, 1, added('eins'))
  await saved()
  first.change(id, 1, added('zwei'))
  void first.commit(id)
  await vi.advanceTimersByTimeAsync(0)
  await endPage(world, first)
  expect(await entries()).toEqual(['eins', 'zwei'])
  expect(await texts()).toEqual([])
})

it('schließt ein Fenster nach dem Verwerfen, entsteht nichts neu', async () => {
  const { id, first, texts } = await twoWindows()
  first.change(id, 1, added('eins'))
  await saved()
  await first.discard(id)
  await close(first)
  expect(await texts()).toEqual([])
})
