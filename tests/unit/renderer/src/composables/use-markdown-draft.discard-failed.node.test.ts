/** Erneute Eingabe nach einer abgelehnten Löschung der eigenen Markdown-Sicherung (dateien/101). */
import { deferred } from '@tests/support/deferred'
import { afterEach, expect, it, vi } from 'vitest'
import { path, setup, tick } from './use-markdown-draft.discard.testutil'

const draft = { text: 'ZWEI', baseText: 'x', baseHash: 'h1' }

afterEach(() => vi.useRealTimers())

it.each([
  { change: 'löscht', replacement: null },
  { change: 'gleichlautend ersetzt', replacement: draft }
])(
  'berücksichtigt beim erneuten Tippen, dass ein anderer Zugriff die verworfene Revision $change',
  async ({ replacement }) => {
    const { api, current, edits, stored } = await setup()
    const field = current()
    const write = api.preview.writeMarkdownDraft
    field.input(draft.text)
    await tick()
    expect(write).toHaveBeenCalledExactlyOnceWith({ path, expected: null, draft })
    expect(field.draft.busy.value).toBe(false)
    const original = stored()!
    expect(original).toMatchObject(draft)

    const release = deferred<void>()
    const apply = write.getMockImplementation()!
    write.mockImplementationOnce(async (request) => {
      await release.promise
      return apply(request)
    })
    const leave = edits.confirmLeave()
    await tick()
    edits.asking!.resolve('discard')
    expect(await leave).toBe(true)
    expect(field.guard.canAutoSave()).toBe(false)
    expect(write).toHaveBeenNthCalledWith(2, { path, expected: original.revision, draft: null })
    expect(stored()).toEqual(original)

    // Ein anderer Zugriff auf denselben nachgebildeten Speicher kommt vor der wartenden Löschung zum Zug.
    const changed = await write({ path, expected: original.revision, draft: replacement })
    const foreign = stored()
    expect(changed).toEqual({ revision: foreign?.revision ?? null })
    expect(foreign?.revision).not.toBe(original.revision)
    release.resolve()
    await expect(write.mock.results[1]?.value).resolves.toEqual({ reason: 'changed' })
    await tick()

    field.input(draft.text)
    await vi.advanceTimersByTimeAsync(250)
    expect(field.model.draft.value).toBe(draft.text)
    expect(field.guard.canAutoSave()).toBe(true)
    if (replacement) {
      expect(foreign).toMatchObject(draft)
      expect(stored()).toEqual(foreign)
      expect(['changed', foreign!.revision]).toContain(field.draft.failure.value ?? field.draft.offer.value?.revision)
    } else {
      expect(foreign).toBeNull()
      expect(stored()).toMatchObject(draft)
      expect(stored()?.revision).not.toBe(original.revision)
      expect(field.draft.failure.value).toBeUndefined()
    }
    field.detach()
  }
)

it('sichert den gleichen Text unter einer neuen Revision, wenn nur das Löschen vorübergehend scheitert', async () => {
  const { api, current, edits, stored } = await setup()
  const field = current()
  const write = api.preview.writeMarkdownDraft
  field.input(draft.text)
  await tick()
  const original = stored()!
  expect(original).toMatchObject(draft)
  expect(field.draft.busy.value).toBe(false)

  write.mockResolvedValueOnce({ reason: 'unavailable' })
  const leave = edits.confirmLeave()
  await tick()
  edits.asking!.resolve('discard')
  expect(await leave).toBe(true)
  await tick()
  expect(write).toHaveBeenLastCalledWith({ path, expected: original.revision, draft: null })
  expect(field.draft.failure.value).toBe('unavailable')
  expect(stored()).toEqual(original)

  field.input(draft.text)
  await vi.advanceTimersByTimeAsync(250)
  expect(stored()).toMatchObject(draft)
  expect(stored()?.revision).not.toBe(original.revision)
  expect(field.draft.failure.value).toBeUndefined()
  field.detach()
})

it('holt die vorgemerkte Eingabe nach einer verspäteten Ablehnung des Löschens nach', async () => {
  const { api, current, edits, stored } = await setup()
  const field = current()
  const write = api.preview.writeMarkdownDraft
  field.input(draft.text)
  await tick()
  const original = stored()!
  expect(original).toMatchObject(draft)

  const answer = deferred<{ reason: 'unavailable' }>()
  write.mockImplementationOnce(() => answer.promise)
  const leave = edits.confirmLeave()
  await tick()
  edits.asking!.resolve('discard')
  expect(await leave).toBe(true)
  expect(write).toHaveBeenLastCalledWith({ path, expected: original.revision, draft: null })
  field.input(draft.text)
  await vi.advanceTimersByTimeAsync(250)
  expect(write).toHaveBeenCalledTimes(2)
  answer.resolve({ reason: 'unavailable' })
  await tick()
  expect(write).toHaveBeenCalledTimes(3)
  expect(write).toHaveBeenLastCalledWith({ path, expected: original.revision, draft })
  expect(stored()).toMatchObject(draft)
  expect(stored()?.revision).not.toBe(original.revision)
  expect(field.draft.failure.value).toBeUndefined()
  field.detach()
})
