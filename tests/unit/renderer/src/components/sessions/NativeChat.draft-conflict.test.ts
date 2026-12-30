/** Entwürfe im nativen Chat, wenn ein anderes Fenster gespeichert hat und das Nachlesen ausbleibt. */
import { flushPromises } from '@vue/test-utils'
import { parse } from 'valibot'
import { afterEach, assert, expect, it, onTestFinished, vi } from 'vitest'
import { contract } from '@src/shared/contract'
import { useNativeChatStore } from '@src/renderer/src/stores/native-chat'
import type { SavedDraft } from '@src/shared/sessions/native-draft'
import { deferred } from '@tests/support/deferred'
import { initial, link, mounts, open, running, sessionId } from './native-chat-context-world'

const unsaved = 'Entwurf nicht lokal gespeichert. Prüfe Änderungen in einem anderen Fenster.'
const task = (id: string, text: string): SavedDraft['items'][number] => ({
  id,
  text,
  quote: '',
  references: [],
  options: { model: 'm', effort: null, profile: 'read-only' }
})

const plan = {
  commandId: 'plan',
  phase: 'review' as const,
  goal: 'Gehen',
  steps: [{ text: 'Weg prüfen', done: false }]
}

async function collision(original: SavedDraft['items'], incoming: SavedDraft['items'], sent: string[] = []) {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  const first: SavedDraft = { text: 'A', revision: 'r1', quote: '', references: [], items: original }
  const snapshot = parse(contract.native.snapshot.output, { value: { ...initial, draft: first } })
  assert('value' in snapshot)
  const { wrapper, start, api, pinia } = await open([link], false, snapshot.value)
  const draft = useNativeChatStore(pinia).draftFor(initial.snapshot.sessionId)
  let latest: SavedDraft = { ...first, revision: 'r2', text: 'C', items: incoming, plan }
  api.answer(contract.native.saveDraft, ({ previous, draft }) => {
    if (previous !== latest.revision) return { reason: 'busy' }
    latest = draft
    return { value: true }
  })
  api.native.snapshot.mockImplementation(async () => ({
    value: {
      ...initial,
      draft: latest,
      history: sent.map((commandId) => ({ commandId, prompt: 'Gesendet', events: [] }))
    }
  }))
  const field = wrapper.get<HTMLTextAreaElement>('form textarea')
  await field.setValue('B')
  async function conflict() {
    await vi.advanceTimersByTimeAsync(180)
    expect(api.native.saveDraft).toHaveBeenCalledOnce()
    expect(wrapper.get('.queue .stored').text()).toBe('Gespeicherten Entwurf')
  }
  async function choose(stored: boolean) {
    await wrapper.get(stored ? '.queue .stored' : '.queue .local').trigger('click')
    await vi.advanceTimersByTimeAsync(180)
    expect(start).not.toHaveBeenCalled()
  }
  return { wrapper, field, draft, api, start, conflict, choose, saved: () => latest }
}

afterEach(() => {
  vi.useRealTimers()
})

async function waitingForDraft(items: SavedDraft['items'] = []) {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  const pending = deferred<void>()
  onTestFinished(() => pending.resolve())
  const original: SavedDraft = { text: 'A', revision: 'original', quote: '', references: [], items: [] }
  const state = { ...initial, draft: original }
  const { wrapper, start, api } = await open([link], false, state)
  const field = wrapper.get('textarea')
  expect(field.element.value).toBe('A')

  let stored: SavedDraft = { ...original, revision: 'extern', text: 'C', items }
  api.answer(contract.native.saveDraft, ({ previous, draft }) => {
    if (previous !== stored.revision) return { reason: 'busy' }
    stored = draft
    return { value: true }
  })
  const { snapshot, saveDraft } = api.native
  snapshot.mockImplementation(async () => {
    await pending.promise
    return { value: { ...initial, draft: stored } }
  })

  await field.setValue('B')
  await vi.advanceTimersByTimeAsync(180)
  expect(saveDraft).toHaveBeenCalledExactlyOnceWith({
    sessionId,
    previous: 'original',
    draft: expect.objectContaining({ text: 'B', items: [] })
  })
  expect(snapshot.mock.calls).toEqual([[sessionId], [sessionId]])
  expect(wrapper.get<HTMLButtonElement>('.send').element.disabled).toBe(true)

  async function expire() {
    await vi.advanceTimersByTimeAsync(10_000)
    pending.resolve()
    await flushPromises()
    expect(wrapper.get('.queue [role="status"]').text()).toBe(unsaved)
    expect(wrapper.find('.queue .stored').exists()).toBe(false)
  }
  return { wrapper, field, start, saveDraft, snapshot, expire, pending, stored: () => stored }
}

it('übernimmt nach erneutem Lesen auch den ungesendeten Folgeauftrag und lässt ihn pausiert', async () => {
  const options = { model: 'm', effort: null, profile: 'read-only' } as const
  const item = { id: 'later', text: 'Danach prüfen', options, quote: '', references: [] }
  const { wrapper, field, expire, saveDraft, snapshot, start, stored } = await waitingForDraft([item])
  await expire()
  await wrapper.get('.retry-draft').trigger('click')
  await flushPromises()
  expect(snapshot).toHaveBeenCalledTimes(3)
  const choice = wrapper.get('.queue .stored')
  expect(choice.text()).toBe('Gespeicherten Entwurf')
  await choice.trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  expect(field.element.value).toBe('C')
  expect(stored()).toMatchObject({ text: 'C', items: [item] })
  expect(stored().items).toEqual([item])
  expect(wrapper.findAll('section.queue li p').map((row) => row.text())).toEqual(['Danach prüfen'])
  expect(wrapper.get('section.queue [role="status"]').text()).toBe('Pausiert')
  expect(saveDraft).toHaveBeenCalledTimes(2)
  expect(start).not.toHaveBeenCalled()
})

it('sichert den ursprünglichen Text nach einem Konflikt erst nach ausdrücklicher Wahl über die fremde Fassung', async () => {
  const { wrapper, field, expire, saveDraft, start, stored } = await waitingForDraft()
  await expire()
  await field.setValue('A')
  await vi.advanceTimersByTimeAsync(180)
  const retry = wrapper.find('.retry-draft')
  // Der automatische Versuch kann den Konflikt schon wieder angezeigt haben.
  expect(wrapper.get('.queue [role="status"], .queue [role="alert"]').text()).toBe(
    retry.exists() ? unsaved : 'Es gibt zwei Entwürfe. Welchen möchtest du behalten?'
  )
  if (retry.exists()) await retry.trigger('click')
  await flushPromises()
  expect(saveDraft).toHaveBeenCalledTimes(2)
  expect(saveDraft).toHaveBeenLastCalledWith({
    sessionId,
    previous: 'original',
    draft: expect.objectContaining({ text: 'A' })
  })
  expect(stored().text).toBe('C')
  expect(field.element.value).toBe('A')
  await wrapper.get('.queue .local').trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  expect(saveDraft).toHaveBeenCalledTimes(3)
  expect(saveDraft).toHaveBeenLastCalledWith({
    sessionId,
    previous: 'extern',
    draft: expect.objectContaining({ text: 'A' })
  })
  expect(stored().text).toBe('A')
  expect(stored().revision).not.toBe('extern')
  expect(wrapper.find('.retry-draft').exists()).toBe(false)
  expect(start).not.toHaveBeenCalled()
})

it('gibt die während des Nachlesens geänderte Eingabe nach einer Frist zum Senden frei', async () => {
  const { wrapper, field, saveDraft, snapshot, start } = await waitingForDraft()
  await field.setValue('Neue Eingabe')
  await vi.advanceTimersByTimeAsync(9_999)
  const send = wrapper.get<HTMLButtonElement>('.send')
  expect(send.element.disabled).toBe(true)
  await vi.advanceTimersByTimeAsync(1)
  expect(send.element.disabled).toBe(false)
  await vi.advanceTimersByTimeAsync(180)
  expect(wrapper.get('.queue [role="status"]').text()).toBe(unsaved)
  expect(field.element.value).toBe('Neue Eingabe')
  expect(saveDraft).toHaveBeenCalledTimes(1)
  expect(snapshot).toHaveBeenCalledTimes(2)
  expect(start).not.toHaveBeenCalled()
  send.element.click()
  await flushPromises()
  expect(start).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ sessionId, prompt: 'Neue Eingabe' }))
})

it.each([0, 10_000])('wiederholt beim Schließen nach %i ms den abgewiesenen Schreibversuch nicht', async (elapsed) => {
  const { wrapper, pending, saveDraft, snapshot, start } = await waitingForDraft()
  await vi.advanceTimersByTimeAsync(elapsed)
  const mounted = mounts.pop()
  expect(mounted).toBe(wrapper)
  wrapper.unmount()
  pending.resolve()
  await flushPromises()
  await vi.advanceTimersByTimeAsync(10_180)
  expect(saveDraft).toHaveBeenCalledTimes(1)
  expect(snapshot).toHaveBeenCalledTimes(2)
  expect(start).not.toHaveBeenCalled()
})

it('wartet beim Schließen auf die laufende Sicherung der Wahl und schreibt sie nur einmal', async () => {
  const { wrapper, api, conflict, choose, saved } = await collision([], [])
  await conflict()
  const pending = deferred<void>()
  onTestFinished(() => pending.resolve())
  api.native.saveDraft.mockImplementationOnce(async () => {
    await pending.promise
    return { value: true }
  })
  await choose(false)
  expect(api.native.saveDraft).toHaveBeenCalledTimes(2)
  expect(api.native.saveDraft).toHaveBeenLastCalledWith(
    expect.objectContaining({ previous: saved().revision, draft: expect.objectContaining({ text: 'B' }) })
  )
  expect(mounts.pop()).toBe(wrapper)
  wrapper.unmount()
  pending.resolve()
  await flushPromises()
  expect(api.native.saveDraft).toHaveBeenCalledTimes(2)
})

it.each([true, false])(
  'schützt bei der Wahl alle offenen Aufträge und filtert den Verlauf (gespeichert %s)',
  async (stored) => {
    const gone = task('gone', 'Entfernt')
    const seen = task('seen', 'Schon begonnen')
    const before = task('existing', 'Vorher')
    const after = task('existing', 'Anderswo geändert')
    const pending = task('shared', 'Nachsehen')
    const local = task('mine', 'Nachsehen')
    const { draft, wrapper, api, field, saved, choose, conflict } = await collision(
      [gone, before],
      [pending, seen, after],
      [seen.id]
    )
    draft.queue.items.push({ ...local, attachments: [] })
    await conflict()
    await choose(stored)
    expect(saved().items).toEqual([pending, after, local])
    expect(saved().text).toBe(stored ? 'C' : 'B')
    expect(field.element.value).toBe(saved().text)
    expect(draft.queue.items.map((row) => row.id)).toEqual(['shared', 'existing', 'mine'])
    expect(wrapper.get('section.queue [role="status"]').text()).toBe('Pausiert')
    expect(api.native.saveDraft).toHaveBeenCalledTimes(2)
    expect(api.native.saveDraft).toHaveBeenLastCalledWith(expect.objectContaining({ previous: 'r2' }))
    if (stored) {
      expect(saved().plan).toEqual(plan)
      expect(draft.plan).toEqual(plan)
      await vi.waitFor(() =>
        expect(wrapper.get<HTMLTextAreaElement>('.native-plan textarea').element.value).toBe('Weg prüfen')
      )
    }
  }
)

it('übernimmt die gelesene Fassung mit ihrem Plan ohne erneutes Speichern', async () => {
  const { draft, conflict, choose, saved, api } = await collision([], [])
  await conflict()
  await choose(true)
  expect(saved()).toMatchObject({ text: 'C', plan, revision: 'r2' })
  expect(draft.plan).toEqual(plan)
  expect(api.native.saveDraft).toHaveBeenCalledOnce()
})

it.each([true, false])(
  'lässt die lokale Änderung bei widersprüchlicher Bearbeitung stehen und nach Klärung wählen (extern entfernt %s)',
  async (removed) => {
    const first = task('same', 'Bisher')
    const incoming = removed ? [] : [task('same', 'Fremder Text')]
    const { wrapper, field, saved, choose, conflict, api } = await collision([first], incoming)
    const edit = async (text: string) => {
      await wrapper.get('section.queue .edit').trigger('click')
      await wrapper.get('section.queue textarea').setValue(text)
      await wrapper.get('section.queue .apply').trigger('click')
    }
    await edit('Eigene Änderung')
    await conflict()
    await choose(removed)
    const problem = wrapper.get('.queue [role="alert"]').text()
    expect(problem).toContain('Eigene Änderung')
    expect(problem).toContain('wähle')
    if (!removed) expect(problem).toContain('Fremder Text')
    expect(wrapper.get<HTMLButtonElement>('.queue .stored').element.disabled).toBe(true)
    expect(wrapper.get<HTMLButtonElement>('.queue .local').element.disabled).toBe(true)
    expect(saved()).toMatchObject({ text: 'C', revision: 'r2', items: incoming })
    expect(api.native.saveDraft).toHaveBeenCalledOnce()
    expect(field.element.value).toBe('B')
    expect(wrapper.get('section.queue li p').text()).toBe('Eigene Änderung')
    if (removed) await wrapper.get('section.queue .remove').trigger('click')
    else {
      await wrapper.get('section.queue .edit').trigger('click')
      await wrapper.get('section.queue textarea').setValue('Fremder Text')
      expect(wrapper.get<HTMLButtonElement>('.queue .local').element.disabled).toBe(true)
      expect(wrapper.get<HTMLButtonElement>('.queue .stored').element.disabled).toBe(true)
      await wrapper.get('section.queue .apply').trigger('click')
    }
    expect(field.element.value).toBe('B')
    await choose(false)
    expect(wrapper.find('.queue .stored').exists()).toBe(false)
    expect(field.element.value).toBe('B')
    expect(saved().text).toBe('B')
    expect(saved().items).toEqual(incoming)
  }
)

it.each([true, false])(
  'holt einen lokal entfernten Auftrag nicht zur automatischen Folge zurück (gespeichert %s)',
  async (stored) => {
    const first = task('1', 'Start')
    const rows = [first, task('2', 'Entfernt')]
    const { wrapper, api, saved, choose, conflict, start } = await collision(rows, rows)
    await wrapper.findAll('section.queue .remove')[1]!.trigger('click')
    await conflict()
    await choose(stored)
    expect.soft(saved().items).toEqual([first])
    expect(wrapper.get('section.queue [role="status"]').text()).toBe('Pausiert')
    await wrapper.get('section.queue .next').trigger('click')
    await flushPromises()
    expect(start).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ commandId: '1', prompt: 'Start' }))
    const active = running.snapshot
    if (active.phase !== 'active') throw Error('Start fehlt')
    api.emitFor('native.updated', sessionId, {
      kind: 'completed',
      sessionId: active.sessionId,
      runId: active.runId,
      sequence: 2
    })
    await flushPromises()
    expect(start).toHaveBeenCalledOnce()
  }
)

it.each([true, false])('behält die gewählte Reihenfolge der gemeinsamen Aufträge (gespeichert %s)', async (stored) => {
  const rows = [task('a', 'Erster'), task('b', 'Zweiter')]
  const { wrapper, saved, conflict, choose } = await collision(rows, rows)
  await wrapper.findAll('section.queue .up')[1]!.trigger('click')
  await conflict()
  await choose(stored)
  const expected = stored ? rows : [...rows].reverse()
  expect(saved().items).toEqual(expected)
  expect(wrapper.findAll('section.queue li p').map((row) => row.text())).toEqual(expected.map((row) => row.text))
  expect(wrapper.get('section.queue [role="status"]').text()).toBe('Pausiert')
})

it.each([true, false])(
  'kündigt den hier entfernten und anderswo geänderten Auftrag vor der Wahl an (gespeichert %s)',
  async (stored) => {
    const first = task('same', 'Bisher')
    const incoming = [task('same', 'Anderswo geändert')]
    const { wrapper, field, saved, choose, conflict } = await collision([first], incoming)
    await wrapper.get('section.queue .remove').trigger('click')
    await conflict()
    expect(wrapper.get('.queue [role="alert"]').text()).toContain('Anderswo geändert')
    expect(field.element.value).toBe('B')
    await choose(stored)
    expect(wrapper.find('.queue .stored').exists()).toBe(false)
    expect(field.element.value).toBe(stored ? 'C' : 'B')
    expect(saved().items).toEqual(incoming)
    expect(wrapper.get('section.queue li p').text()).toBe('Anderswo geändert')
    expect(wrapper.get('section.queue [role="status"]').text()).toBe('Pausiert')
  }
)

it('nennt die überzähligen Aufträge und erlaubt die Wahl nach Entfernen im selben Chat', async () => {
  const incoming = Array.from({ length: 49 }, (_, n) => task('id-' + n, 'Noch offen ' + n))
  const { wrapper, field, saved, draft, api, choose, conflict } = await collision([], incoming)
  for (const id of ['Neu', 'Mehr', 'Noch mehr']) draft.queue.items.push({ ...task(id, id), attachments: [] })
  await conflict()
  await choose(true)
  expect(wrapper.get('.queue [role="alert"]').text()).toContain('2 Aufträge')
  expect(wrapper.get('.queue [role="alert"]').text()).toContain('Mehr')
  expect(api.native.saveDraft).toHaveBeenCalledOnce()
  expect(saved().items).toEqual(incoming)
  expect(field.element.value).toBe('B')
  expect(draft.queue.items).toHaveLength(3)
  await wrapper.findAll('section.queue .remove')[2]!.trigger('click')
  await wrapper.findAll('section.queue .remove')[1]!.trigger('click')
  expect(field.element.value).toBe('B')
  await choose(false)
  expect(wrapper.find('.queue .stored').exists()).toBe(false)
  expect(field.element.value).toBe('B')
  expect(saved().text).toBe('B')
  expect(saved().items).toEqual([...incoming, task('Neu', 'Neu')])
  expect(wrapper.get('section.queue [role="status"]').text()).toBe('Pausiert')
})
