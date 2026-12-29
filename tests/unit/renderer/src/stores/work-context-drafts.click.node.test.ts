/** Bestätigen gilt der Fassung beim Klick, auch während einer Sicherung oder eines Abgleichs (native-agent-sessions/120). */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { contract } from '@src/shared/contract'
import { deferred } from '@tests/support/deferred'
import { added, delaySave, openWindow, saved, twoWindows } from './work-context-drafts.windows.testutil'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

const { workContexts } = contract
const tick = () => vi.advanceTimersByTimeAsync(0)

it('bestätigt nach langsamem Sichern nur den gezeigten Text und Titel, die nächste Fassung übersteht einen Neustart', async () => {
  const world = await twoWindows()
  const { id, first, api, entries } = world
  const answer = delaySave(world)
  const one = added('eins')
  first.change(id, 1, one)
  first.rename(id, 1, 'Gezeigt')
  await saved()
  const done = first.commit(id)
  first.change(id, 1, { kind: 'edit', id: one.entry.id, text: 'zwei' })
  first.rename(id, 1, 'Später')
  await tick()
  expect(api.workContexts.update).not.toHaveBeenCalled()
  await answer()
  expect(await done).toMatchObject({ title: 'Gezeigt', revision: 2 })
  expect(await entries()).toEqual(['eins'])
  const rest = { title: 'Später', changes: [{ kind: 'edit', id: one.entry.id, text: 'zwei', base: 2 }] }
  expect(first.drafts[id]).toMatchObject(rest)
  await saved()
  expect(await openWindow().restore(id)).toMatchObject(rest)
})

it('der erst beim zweiten Klick geänderte Titel überschreibt keinen inzwischen bestätigten fremden Titel', async () => {
  const world = await twoWindows()
  const { first, second, id, entries } = world
  const answer = delaySave(world)
  first.change(id, 1, added('Notiz'))
  await saved()
  const note = first.commit(id)
  first.rename(id, 1, 'Mein Titel')
  const title = first.commit(id)
  second.rename(id, 1, 'Anderer Titel')
  expect(await second.commit(id)).toMatchObject({ title: 'Anderer Titel', revision: 2 })
  await answer()
  await note
  expect(await title).toMatchObject({
    title: 'Anderer Titel',
    conflicts: [{ proposal: { kind: 'rename', title: 'Mein Titel' } }]
  })
  expect(await entries()).toEqual(['Notiz'])
})

it('auch nach einem Titelkonflikt entscheidet der zweite Klick nicht über den fremden Stand', async () => {
  const world = await twoWindows()
  const { first, second, id } = world
  const answer = delaySave(world)
  first.rename(id, 1, 'Eins')
  await saved()
  const one = first.commit(id)
  first.rename(id, 1, 'Zwei')
  const two = first.commit(id)
  first.rename(id, 1, 'Drei')
  second.rename(id, 1, 'Fremd')
  expect(await second.commit(id)).toMatchObject({ title: 'Fremd' })
  await answer()
  await one
  const result = await two
  expect(result?.title).toBe('Fremd')
  expect(result?.conflicts.map(({ proposal }) => proposal)).toContainEqual({ kind: 'rename', title: 'Zwei' })
  await saved()
  expect(await openWindow().restore(id)).toMatchObject({ title: 'Drei', titleBase: 1 })
})

it.each([false, true])(
  'nach fremder Bestätigung gilt der Klick der eigenen Zeile, weitere Eingabe: %s',
  async (later) => {
    const world = await twoWindows()
    const { first, second, id, api } = world
    first.rename(id, 1, 'Anfang')
    await saved()
    const original = (await second.restore(id))!
    first.rename(id, 1, 'Gezeigt')
    second.rename(id, 1, 'Fremd')
    expect(await second.commit(id)).toMatchObject({ title: 'Fremd', revision: 2 })
    const release = delaySave(world)
    await saved()
    const done = first.commit(id)
    if (later) first.rename(id, 1, 'Danach')
    await release()
    expect(await done).toMatchObject({
      title: 'Fremd',
      conflicts: [{ proposal: { kind: 'rename', title: 'Gezeigt' } }]
    })
    const own = vi.mocked(api.workContexts.update).mock.calls.at(-1)![0]
    expect(own.draftId).not.toBe(original.id)
    expect(own.operationId).not.toBe(original.operationId)
    if (later) {
      expect(own).not.toHaveProperty('draftSaved')
      expect(first.drafts[id]?.title).toBe('Danach')
      await saved()
      expect((await openWindow().restore(id))?.title).toBe('Danach')
    } else {
      expect(own.draftSaved).toBeDefined()
      expect(await first.loadStored(id)).toEqual([])
    }
  }
)

it('bestätigt nach dem Verwerfen auch dann nichts, wenn schon ein anderer Entwurf offen ist', async () => {
  const world = await twoWindows()
  const { id, first, second, api, entries, texts } = world
  second.change(id, 1, added('anderer'))
  await saved()
  const other = second.drafts[id]!.id
  await first.loadStored(id)
  const answer = delaySave(world)
  first.change(id, 1, added('verworfen'))
  await saved()
  const done = first.commit(id)
  const discarded = first.discard(id)
  expect(await first.adopt(id, other)).toBe(true)
  await answer()
  expect(await discarded).toBe(true)
  expect(await done).toBeUndefined()
  expect(api.workContexts.update).not.toHaveBeenCalled()
  expect(await entries()).toEqual([])
  expect(await texts()).toEqual([['anderer']])
  expect(first.drafts[id]?.id).toBe(other)
})

it.each([false, true])(
  'eine noch gezeigte alte Fassung gehört auch nach dem Wechsel zur eigenen Zeile, weitere Eingabe: %s',
  async (later) => {
    const { first, second, id, api } = await twoWindows()
    first.rename(id, 1, 'Anfang')
    await saved()
    await second.restore(id)
    first.rename(id, 1, 'Gezeigt')
    const shown = first.drafts[id]!
    second.rename(id, 1, 'Fremd')
    expect(await second.commit(id)).toMatchObject({ title: 'Fremd' })
    if (later) first.rename(id, 1, 'Danach')
    await saved()
    const own = first.drafts[id]!
    expect(own.id).not.toBe(shown.id)
    expect(await first.commit(id, shown)).toMatchObject({
      title: 'Fremd',
      conflicts: [{ proposal: { kind: 'rename', title: 'Gezeigt' } }]
    })
    const request = vi.mocked(api.workContexts.update).mock.calls.at(-1)![0]
    expect(request.draftId).toBe(own.id)
    expect(request.operationId).not.toBe(shown.operationId)
    if (later) {
      expect(request).not.toHaveProperty('draftSaved')
      await saved()
      expect(await openWindow().restore(id)).toMatchObject({ title: 'Danach' })
    } else {
      expect(request.operationId).toBe(own.operationId)
      expect(request.draftSaved).toBeDefined()
      expect(await first.loadStored(id)).toEqual([])
    }
  }
)

it('ein Aufruf ohne offenen Entwurf erfasst keine erst danach begonnene Eingabe', async () => {
  const { first, id, api, texts } = await twoWindows()
  const done = first.commit(id)
  first.change(id, 1, added('danach'))
  expect(await done).toBeUndefined()
  expect(api.workContexts.update).not.toHaveBeenCalled()
  await saved()
  expect(await texts()).toEqual([['danach']])
})

/** Die erste Bestätigung ist schon im Bestand, nur die Antwort fehlt. Der Abgleich kommt verzögert zurück. */
async function retry() {
  const world = await twoWindows()
  const { id, first, api, confirm } = world
  const one = added('eins')
  first.change(id, 1, one)
  api.answer(workContexts.update, async (request) => {
    expect(await confirm(request)).toHaveProperty('value')
    return { reason: 'storage' }
  })
  expect(await first.commit(id)).toBeUndefined()
  await saved()
  const answer = deferred<void>()
  api.answer(workContexts.update, async (request) => {
    const reply = await confirm(request)
    await answer.promise
    return reply
  })
  return { ...world, one, finish: answer.resolve }
}

it('beim Abgleich bleibt die nach dem zweiten Klick gesicherte Zeile bis zur Sicherung des Rests erhalten', async () => {
  const { first, id, api, entries, texts, finish } = await retry()
  const two = added('zwei')
  first.change(id, 1, two)
  const done = first.commit(id)
  await tick()
  first.change(id, 1, added('drei'))
  await saved()
  finish()
  expect(await done).toMatchObject({ revision: 3 })
  const [original, again, rest] = vi.mocked(api.workContexts.update).mock.calls.map(([request]) => request)
  expect(again?.operationId).toBe(original?.operationId)
  expect(rest?.changes).toEqual([two])
  expect(rest).not.toHaveProperty('draftSaved')
  expect(await entries()).toEqual(['eins', 'zwei'])
  expect((await texts()).flat()).toContain('drei')
  await saved()
  expect(await texts()).toEqual([['drei']])
})

it('übernimmt während des Abgleichs keinen danach gewählten Entwurf', async () => {
  const { first, second, id, api, entries, finish } = await retry()
  second.change(id, 2, added('anderer'))
  await saved()
  const other = second.drafts[id]!.id
  await first.loadStored(id)
  first.change(id, 1, added('eigener'))
  const done = first.commit(id)
  await tick()
  expect(api.workContexts.update).toHaveBeenCalledTimes(2)
  expect(await first.adopt(id, other)).toBe(true)
  finish()
  await done
  expect(api.workContexts.update).toHaveBeenCalledTimes(2)
  expect(await entries()).toEqual(['eins'])
  expect(first.drafts[id]?.id).toBe(other)
})

it('bei einer Rückkehr zum ersten Wort während des Abgleichs bleibt auch diese Eingabe erhalten', async () => {
  const { first, id, one, entries, finish } = await retry()
  const edit = (text: string) => first.change(id, 1, { kind: 'edit', id: one.entry.id, text })
  edit('zwei')
  const done = first.commit(id)
  await tick()
  edit('eins')
  finish()
  expect(await done).toMatchObject({ revision: 3 })
  expect(await entries()).toEqual(['zwei'])
  const rest = { changes: [{ kind: 'edit', id: one.entry.id, text: 'eins', base: 3 }] }
  expect(first.drafts[id]).toMatchObject(rest)
  await saved()
  expect(await openWindow().restore(id)).toMatchObject(rest)
})
