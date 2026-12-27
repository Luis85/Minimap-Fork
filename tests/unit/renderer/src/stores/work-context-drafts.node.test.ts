import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeApi } from '../../../api-module'
import type { FakeApi } from '../../../fake-api'
import { contract } from '@src/shared/contract'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import {
  CONFIRM_WAIT_MS,
  DRAFT_DELAY_MS,
  LEAVE_SAVE_MS,
  useWorkContextDraftsStore
} from '@src/renderer/src/stores/work-context-drafts'
import { useWorkContextsStore } from '@src/renderer/src/stores/work-contexts'

const id = '7d444840-9dc0-41e8-a0e4-6c3b2b4b6f11'
const entry = { id: '5e1f0a2b-3c4d-4e5f-8a6b-7c8d9e0f1a2b', section: 'notes', text: 'a' }
const context = {
  id,
  projectId: '0c1a5f2e-62d6-4f7b-9a26-0e0f7a6f5e11',
  title: 'Stand',
  revision: 1,
  created: 1,
  updated: 1,
  entries: [entry],
  conflicts: []
}
const edit = (text: string) => ({ kind: 'edit', id: entry.id, text }) as const

let api: FakeApi
beforeEach(() => {
  vi.useFakeTimers()
  api = fakeApi()
  setActivePinia(createPinia())
  api.answer(contract.workContexts.saveDraft, ({ draft }) => ({ value: { ...draft, saved: 5 } }))
})
afterEach(() => vi.useRealTimers())

describe('Entwürfe zu Arbeitsständen (M15, Ticket 50)', () => {
  it('sichert Eingaben verzögert als Entwurf, getrennt vom bestätigten Inhalt', async () => {
    const drafts = useWorkContextDraftsStore()
    const contexts = useWorkContextsStore()
    contexts.follow()
    contexts.show(context)
    drafts.change(id, 1, edit('b'))
    expect(drafts.unsaved).toEqual([id])
    await vi.advanceTimersByTimeAsync(DRAFT_DELAY_MS)
    expect(api.workContexts.saveDraft).toHaveBeenCalledTimes(1)
    expect(drafts.unsaved).toEqual([])
    // Eine fremde Änderung liest den Stand neu und lässt den Entwurf, wie er ist.
    api.answer(contract.workContexts.read, () => ({ value: { ...context, revision: 2 } }))
    api.emit('workContexts.changed', { id, revision: 2 })
    await vi.waitFor(() => expect(contexts.current?.revision).toBe(2))
    expect(drafts.drafts[id]).toMatchObject({ base: 1, changes: [edit('b')] })
    drafts.rename(id, 2, 'Neu')
    expect(drafts.drafts[id]).toMatchObject({ base: 1, title: 'Neu', changes: [edit('b')] })
  })
  it('bestätigt gegen die Basis des Entwurfs und gleicht einen offenen Ausgang mit derselben ID ab', async () => {
    const drafts = useWorkContextDraftsStore()
    drafts.change(id, 1, edit('b'))
    api.answer(contract.workContexts.update, () => ({ reason: 'storage' }))
    expect(await drafts.commit(id)).toBeUndefined()
    const first = vi.mocked(api.workContexts.update).mock.calls[0]?.[0]
    expect(first).toMatchObject({ id, base: 1, changes: [edit('b')], draftId: drafts.drafts[id]?.id })
    // Weiter getippt, während der Ausgang offen ist: Der Entwurf bekommt eine eigene ID.
    drafts.change(id, 1, edit('c'))
    expect(drafts.drafts[id]?.operationId).not.toBe(first?.operationId)
    api.answer(contract.workContexts.update, ({ operationId, changes }) => ({
      value: {
        ...context,
        revision: operationId === first?.operationId ? 2 : 3,
        entries: [{ ...entry, text: changes[0]?.kind === 'edit' ? changes[0].text : '' }]
      }
    }))
    const done = await drafts.commit(id)
    const calls = vi.mocked(api.workContexts.update).mock.calls.map(([call]) => call)
    // Der Sicherungsstand gehört nicht zum Vorgang: Er darf seither dazugekommen sein.
    const { draftSaved: _saved, ...retried } = calls[1]!
    expect(retried).toEqual(first)
    expect(calls[2]).toMatchObject({ base: 2, changes: [{ ...edit('c'), base: 2 }] })
    expect(done).toMatchObject({ revision: 3 })
    expect(drafts.drafts[id]).toBeUndefined()
  })
  it('nennt beim Bestätigen den gesicherten Stand, auch wenn das Sichern noch läuft', async () => {
    const drafts = useWorkContextDraftsStore()
    let finish = () => {}
    api.answer(
      contract.workContexts.saveDraft,
      ({ draft }) => new Promise((resolve) => (finish = () => resolve({ value: { ...draft, saved: 7 } })))
    )
    api.answer(contract.workContexts.update, () => ({ value: { ...context, revision: 2 } }))
    drafts.change(id, 1, edit('b'))
    await vi.advanceTimersByTimeAsync(DRAFT_DELAY_MS)
    const done = drafts.commit(id)
    await vi.advanceTimersByTimeAsync(0)
    expect(api.workContexts.update).not.toHaveBeenCalled()
    finish()
    expect(await done).toMatchObject({ revision: 2 })
    expect(api.workContexts.update).toHaveBeenCalledWith(expect.objectContaining({ draftSaved: 7 }))
  })
  it('nimmt beim Abgleich keine Zeile mit, in der schon Späteres steht, und sichert den Rest darüber', async () => {
    const drafts = useWorkContextDraftsStore()
    let saved = 0
    api.answer(contract.workContexts.saveDraft, ({ draft }) => ({ value: { ...draft, saved: ++saved } }))
    api.answer(contract.workContexts.update, () => ({ reason: 'storage' }))
    drafts.change(id, 1, edit('b'))
    await drafts.commit(id)
    drafts.change(id, 1, edit('c'))
    await vi.advanceTimersByTimeAsync(DRAFT_DELAY_MS)
    const later = saved
    // Der Abgleich gelingt, die Bestätigung des Rests nicht: Dann ist die Zeile die einzige Sicherung von „c“.
    let calls = 0
    api.answer(contract.workContexts.update, () =>
      calls++ === 0 ? { value: { ...context, revision: 2 } } : { reason: 'storage' }
    )
    await drafts.commit(id)
    await vi.advanceTimersByTimeAsync(DRAFT_DELAY_MS)
    const [, retried] = vi.mocked(api.workContexts.update).mock.calls.map(([call]) => call)
    expect(retried).toMatchObject({ changes: [edit('b')] })
    expect(retried).not.toHaveProperty('draftSaved')
    const last = vi.mocked(api.workContexts.saveDraft).mock.lastCall![0].draft
    expect(last).toMatchObject({ known: later, changes: [{ ...edit('c'), base: 2 }] })
  })
  it('zweimal bestätigt und dazwischen getippt: Der eben bestätigte neue Eintrag bleibt', async () => {
    const drafts = useWorkContextDraftsStore()
    const added = (text: string) =>
      ({ kind: 'add', entry: { id: crypto.randomUUID(), section: 'notes', text } }) as const
    const answers: (() => void)[] = []
    let revision = 1
    api.answer(
      contract.workContexts.update,
      () => new Promise((resolve) => answers.push(() => resolve({ value: { ...context, revision: ++revision } })))
    )
    const [one, two] = [added('erster'), added('zweiter')]
    drafts.change(id, 1, one)
    const first = drafts.commit(id)
    await vi.advanceTimersByTimeAsync(0)
    drafts.change(id, 1, two)
    const second = drafts.commit(id)
    await vi.advanceTimersByTimeAsync(0)
    while (answers.length > 0) {
      answers.shift()!()
      await vi.advanceTimersByTimeAsync(0)
    }
    await Promise.all([first, second])
    const sent = vi.mocked(api.workContexts.update).mock.calls.map(([call]) => call.changes)
    expect(sent).toEqual([[one], [one], [two]])
    expect(drafts.drafts[id]).toBeUndefined()
  })
  it('schreibt Verworfenes nach unklarem Ausgang nicht doch noch', async () => {
    const drafts = useWorkContextDraftsStore()
    api.answer(contract.workContexts.update, () => ({ reason: 'storage' }))
    api.answer(contract.workContexts.discardDraft, () => ({ value: true }))
    drafts.change(id, 1, edit('verworfen'))
    await drafts.commit(id)
    await drafts.discard(id)
    api.answer(contract.workContexts.update, () => ({ value: { ...context, revision: 2 } }))
    drafts.change(id, 1, edit('neu'))
    await drafts.commit(id)
    const sent = vi.mocked(api.workContexts.update).mock.calls.map(([call]) => call.changes)
    expect(sent.slice(1)).toEqual([[{ ...edit('neu'), base: 1 }]])
  })
  it('lässt nach dem Abgleich einen inzwischen übernommenen anderen Entwurf und dessen spätere Zeile, wie sie sind', async () => {
    const drafts = useWorkContextDraftsStore()
    const added = { kind: 'add', entry: { id: crypto.randomUUID(), section: 'notes', text: 'X-neu' } } as const
    const other = {
      id: crypto.randomUUID(),
      base: 1,
      operationId: crypto.randomUUID(),
      changes: [edit('Y')],
      saved: 90
    }
    const rows = new Map<string, { id: string; saved: number }>([[other.id, other]])
    let saved = 0
    api.answer(contract.workContexts.saveDraft, ({ draft: { known: _known, ...draft } }) => {
      const row = { ...draft, saved: ++saved }
      rows.set(draft.id, row)
      return { value: row }
    })
    api.answer(contract.workContexts.drafts, () => ({ value: [...rows.values()] as never }))
    api.answer(contract.workContexts.update, () => ({ reason: 'storage' }))
    drafts.change(id, 1, added)
    const mine = drafts.drafts[id]!.id
    await drafts.commit(id)
    // Späteres steht in der eigenen Zeile; dann hin und her zwischen beiden Entwürfen.
    drafts.change(id, 1, edit('später'))
    await vi.advanceTimersByTimeAsync(DRAFT_DELAY_MS)
    await drafts.loadStored(id)
    for (const next of [other.id, mine, other.id]) expect(await drafts.adopt(id, next)).toBe(true)
    api.answer(contract.workContexts.update, () => ({ value: { ...context, revision: 2 } }))
    await drafts.commit(id)
    const [, retried, last] = vi.mocked(api.workContexts.update).mock.calls.map(([call]) => call)
    expect(retried).toMatchObject({ draftId: mine, changes: [added] })
    expect(retried).not.toHaveProperty('draftSaved')
    expect(last).toMatchObject({ draftId: other.id, changes: [edit('Y')] })
  })
  it('eine eigene, aber ältere Zeile nimmt nach dem Abgleich nichts Bestätigtes zurück', async () => {
    const drafts = useWorkContextDraftsStore()
    const added = (text: string) =>
      ({ kind: 'add', entry: { id: crypto.randomUUID(), section: 'notes', text } }) as const
    const [one, two] = [added('eins'), added('zwei')]
    let answer = () => {}
    let rows: never[] = []
    api.answer(
      contract.workContexts.saveDraft,
      ({ draft: { known: _known, ...draft } }) =>
        new Promise((resolve) => {
          answer = () => {
            rows = [{ ...draft, saved: 5 }] as never[]
            resolve({ value: { ...draft, saved: 5 } })
          }
        })
    )
    api.answer(contract.workContexts.drafts, () => ({ value: rows }))
    drafts.change(id, 1, one)
    const older = drafts.drafts[id]!.id
    await vi.advanceTimersByTimeAsync(DRAFT_DELAY_MS)
    drafts.change(id, 1, two)
    // Das Sichern von „eins“ antwortet erst, nachdem das nächste schon lief: Dessen Stand fehlt, der Entwurf gabelt.
    const saveOne = answer
    let saved = 5
    api.answer(contract.workContexts.saveDraft, ({ draft }) =>
      draft.id === older ? { reason: 'stale' } : { value: { ...draft, saved: ++saved } }
    )
    await vi.advanceTimersByTimeAsync(DRAFT_DELAY_MS + LEAVE_SAVE_MS)
    saveOne()
    await vi.advanceTimersByTimeAsync(0)
    expect(drafts.drafts[id]!.id).not.toBe(older)
    api.answer(contract.workContexts.update, () => ({ reason: 'storage' }))
    await drafts.commit(id)
    await vi.advanceTimersByTimeAsync(DRAFT_DELAY_MS)
    await drafts.loadStored(id)
    expect(await drafts.adopt(id, older)).toBe(true)
    let revision = 1
    api.answer(contract.workContexts.update, () => ({ value: { ...context, revision: ++revision } }))
    await drafts.commit(id)
    const sent = vi.mocked(api.workContexts.update).mock.calls.map(([call]) => call.changes)
    expect(sent.slice(1)).toEqual([[one, two], [one]])
  })
  it.each([true, false])(
    'bestätigt und gleich geschlossen: Der bestätigte Entwurf entsteht nicht noch einmal (vorher gesichert: %s)',
    async (isSaved) => {
      const drafts = useWorkContextDraftsStore()
      let answer = () => {}
      api.answer(
        contract.workContexts.update,
        () => new Promise((resolve) => (answer = () => resolve({ value: { ...context, revision: 2 } })))
      )
      drafts.change(id, 1, edit('b'))
      if (isSaved) await vi.advanceTimersByTimeAsync(DRAFT_DELAY_MS)
      const before = vi.mocked(api.workContexts.saveDraft).mock.calls.length
      const done = drafts.commit(id)
      await vi.advanceTimersByTimeAsync(0)
      const leaving = drafts.confirmLeave()
      await vi.advanceTimersByTimeAsync(CONFIRM_WAIT_MS - 1)
      answer()
      expect(await leaving).toBe(true)
      drafts.leave()
      await done
      expect(api.workContexts.saveDraft).toHaveBeenCalledTimes(before)
      expect(drafts.unsaved).toEqual([])
    }
  )
  it('sichert beim Schließen doch, wenn die Bestätigung nicht antwortet oder scheitert', async () => {
    const drafts = useWorkContextDraftsStore()
    let answer = () => {}
    api.answer(
      contract.workContexts.update,
      () => new Promise((resolve) => (answer = () => resolve({ reason: 'storage' })))
    )
    drafts.change(id, 1, edit('b'))
    void drafts.commit(id)
    await vi.advanceTimersByTimeAsync(0)
    const leaving = drafts.confirmLeave()
    await vi.advanceTimersByTimeAsync(CONFIRM_WAIT_MS)
    expect(await leaving).toBe(true)
    expect(api.workContexts.saveDraft).toHaveBeenCalledTimes(1)
    answer()
    await vi.advanceTimersByTimeAsync(0)
    // Endet die Seite ohne Rückfrage, geht Ungesichertes sofort hinaus.
    drafts.change(id, 1, edit('c'))
    void drafts.commit(id)
    await vi.advanceTimersByTimeAsync(0)
    vi.mocked(api.workContexts.saveDraft).mockClear()
    drafts.leave()
    await vi.advanceTimersByTimeAsync(0)
    expect(api.workContexts.saveDraft).toHaveBeenCalledWith({
      id,
      draft: expect.objectContaining({ changes: [edit('c')].map((change) => ({ ...change, base: 1 })) })
    })
  })
  it('eine fremde Fassung unter derselben ID gilt nicht als der gesendete Entwurf', async () => {
    const drafts = useWorkContextDraftsStore()
    const added = { kind: 'add', entry: { id: crypto.randomUUID(), section: 'notes', text: 'von-1' } } as const
    let saved = 0
    api.answer(contract.workContexts.saveDraft, ({ draft }) => ({ value: { ...draft, saved: ++saved } }))
    drafts.change(id, 1, edit('gemeinsam'))
    await vi.advanceTimersByTimeAsync(DRAFT_DELAY_MS)
    const shared = drafts.drafts[id]!
    // Fenster 2 sicherte dieselbe Zeile neu; dieses Fenster gabelt.
    const theirs = { ...shared, changes: [edit('von-2')], saved: 50 }
    api.answer(contract.workContexts.drafts, () => ({ value: [theirs] }))
    api.answer(contract.workContexts.saveDraft, ({ draft }) =>
      draft.id === shared.id ? { reason: 'stale' } : { value: { ...draft, saved: ++saved } }
    )
    drafts.change(id, 1, added)
    await vi.advanceTimersByTimeAsync(DRAFT_DELAY_MS)
    expect(drafts.drafts[id]!.id).not.toBe(shared.id)
    api.answer(contract.workContexts.update, () => ({ reason: 'storage' }))
    await drafts.commit(id)
    await drafts.loadStored(id)
    expect(await drafts.adopt(id, shared.id)).toBe(true)
    api.answer(contract.workContexts.update, () => ({ value: { ...context, revision: 2 } }))
    await drafts.commit(id)
    const last = vi.mocked(api.workContexts.update).mock.lastCall![0]
    expect(last).toMatchObject({ draftId: shared.id, draftSaved: 50, changes: [edit('von-2')] })
    expect(last.changes).toHaveLength(1)
  })
  it('eine späte Ablehnung nach dem Verwerfen berührt den neuen Entwurf nicht', async () => {
    const drafts = useWorkContextDraftsStore()
    const answers: ((reply: { reason: 'invalid' } | { value: typeof context }) => void)[] = []
    api.answer(contract.workContexts.update, () => new Promise((resolve) => answers.push(resolve)))
    api.answer(contract.workContexts.discardDraft, () => ({ value: true }))
    drafts.change(id, 1, edit('alt'))
    const first = drafts.commit(id)
    await vi.advanceTimersByTimeAsync(0)
    await drafts.discard(id)
    drafts.change(id, 1, edit('neu'))
    const second = drafts.commit(id)
    await vi.advanceTimersByTimeAsync(0)
    answers[0]!({ reason: 'invalid' })
    expect(await first).toBeUndefined()
    answers[1]!({ value: { ...context, revision: 2 } })
    expect(await second).toMatchObject({ revision: 2 })
    expect(drafts.drafts[id]).toBeUndefined()
    expect(api.workContexts.saveDraft).not.toHaveBeenCalled()
  })
  it('behält den Entwurf bei endgültiger Ablehnung', async () => {
    const drafts = useWorkContextDraftsStore()
    drafts.change(id, 1, edit('b'))
    api.answer(contract.workContexts.update, () => ({ reason: 'operation-reused' }))
    expect(await drafts.commit(id)).toBeUndefined()
    expect(useWorkContextsStore().problem).toEqual({ reason: 'operation-reused' })
    expect(drafts.drafts[id]).toMatchObject({ changes: [edit('b')] })
    // Die vergebene ID bleibt nicht am Entwurf, sonst wiese der Bestand ihn immer wieder ab.
    const refusedId = vi.mocked(api.workContexts.update).mock.calls[0]?.[0].operationId
    expect(drafts.drafts[id]?.operationId).not.toBe(refusedId)
  })
  it('sichert vor dem Schließen und fragt nur, wenn das nicht gelingt', async () => {
    const drafts = useWorkContextDraftsStore()
    const editing = useEditingStore()
    expect(await drafts.confirmLeave()).toBe(true)
    drafts.change(id, 1, edit('b'))
    expect(await drafts.confirmLeave()).toBe(true)
    drafts.change(id, 1, edit('c'))
    api.answer(contract.workContexts.saveDraft, () => new Promise(() => undefined))
    const leaving = drafts.confirmLeave()
    await vi.advanceTimersByTimeAsync(LEAVE_SAVE_MS)
    await vi.waitFor(() => expect(editing.asking?.message).toBe('Entwurf zum Arbeitsstand nicht gesichert'))
    editing.asking!.resolve('cancel')
    expect(await leaving).toBe(false)
    api.answer(contract.workContexts.saveDraft, () => ({ reason: 'storage' }))
    const again = drafts.confirmLeave()
    await vi.waitFor(() => expect(editing.asking).toBeDefined())
    editing.asking!.resolve('discard')
    expect(await again).toBe(true)
  })
  it('verwirft ausdrücklich und übernimmt nach Neustart den gesicherten Entwurf', async () => {
    const stored = {
      id: crypto.randomUUID(),
      base: 1,
      operationId: crypto.randomUUID(),
      changes: [edit('b')],
      saved: 3
    }
    api.answer(contract.workContexts.drafts, () => ({ value: [stored] }))
    api.answer(contract.workContexts.discardDraft, () => ({ value: true }))
    const drafts = useWorkContextDraftsStore()
    const { saved: _saved, ...restored } = stored
    expect(await drafts.restore(id)).toEqual(restored)
    expect(await drafts.discard(id)).toBe(true)
    expect(api.workContexts.discardDraft).toHaveBeenCalledWith({ id, draftId: stored.id })
    expect(drafts.drafts[id]).toBeUndefined()
  })
  it('überschreibt keinen fremd gesicherten Entwurf: der eigene geht unter neuer ID weiter (P1-7)', async () => {
    const other = '9a1b2c3d-4e5f-4a6b-8c7d-0e1f2a3b4c5d'
    const stored = { id: other, base: 1, operationId: other, changes: [edit('b')], saved: 5 }
    api.answer(contract.workContexts.drafts, () => ({ value: [stored] }))
    api.answer(contract.workContexts.saveDraft, ({ draft }) =>
      draft.id === other ? { reason: 'stale' } : { value: { ...draft, saved: 9 } }
    )
    const drafts = useWorkContextDraftsStore()
    // Beide Fenster übernehmen nach dem Neustart denselben gesicherten Entwurf.
    await drafts.restore(id)
    drafts.change(id, 1, edit('c'))
    await vi.advanceTimersByTimeAsync(DRAFT_DELAY_MS)
    const calls = vi.mocked(api.workContexts.saveDraft).mock.calls.map(([input]) => input.draft)
    expect(calls[0]).toMatchObject({ id: other, known: 5 })
    expect(calls[1]?.id).not.toBe(other)
    expect(calls[1]).not.toHaveProperty('known')
    expect(drafts.drafts[id]).toMatchObject({ changes: [edit('c')] })
    expect(drafts.drafts[id]?.id).toBe(calls[1]?.id)
    expect(drafts.unsaved).toEqual([])
  })

  it('sichert in einem Fenster nacheinander und gabelt den eigenen Entwurf nie', async () => {
    let answer!: () => void
    let stamp = 5
    api.answer(contract.workContexts.saveDraft, ({ draft }) => {
      const reply = { value: { ...draft, saved: stamp++ } }
      return stamp === 6 ? new Promise((resolve) => (answer = () => resolve(reply))) : reply
    })
    const drafts = useWorkContextDraftsStore()
    drafts.change(id, 1, edit('b'))
    const first = drafts.persist(id)
    drafts.change(id, 1, edit('c'))
    const second = drafts.persist(id)
    await vi.waitFor(() => expect(answer).toBeDefined())
    answer()
    await Promise.all([first, second])
    const calls = vi.mocked(api.workContexts.saveDraft).mock.calls.map(([input]) => input.draft)
    expect(calls).toHaveLength(2)
    expect(calls[1]?.id).toBe(calls[0]?.id)
    expect(calls[1]).toMatchObject({ known: 5, changes: [edit('c')] })
  })

  it('hängt am Schließen des Fensters: sichert vor der Antwort an den Hauptprozess', async () => {
    const drafts = useWorkContextDraftsStore()
    const editing = useEditingStore()
    editing.follow()
    drafts.change(id, 1, edit('b'))
    api.emit('app.leaveRequested', 7)
    await vi.waitFor(() => expect(api.app.answerLeave).toHaveBeenCalledWith({ requestId: 7, allowed: true }))
    expect(api.workContexts.saveDraft).toHaveBeenCalledTimes(1)
  })
  it('widerruft die Zustimmung bei späterer Eingabe und löscht Verworfenes erst mit dem Ende des Fensters', async () => {
    const drafts = useWorkContextDraftsStore()
    const editing = useEditingStore()
    api.answer(contract.workContexts.discardDraft, () => ({ value: true }))
    const revoke = vi.fn()
    drafts.change(id, 1, edit('b'))
    expect(await drafts.confirmLeave(revoke)).toBe(true)
    drafts.change(id, 1, edit('c'))
    expect(revoke).toHaveBeenCalledTimes(1)
    api.answer(contract.workContexts.saveDraft, () => ({ reason: 'storage' }))
    const acknowledge = vi.fn()
    const leaving = drafts.confirmLeave(revoke, acknowledge)
    await vi.waitFor(() => expect(editing.asking).toBeDefined())
    expect(acknowledge).toHaveBeenCalled()
    editing.asking!.resolve('discard')
    expect(await leaving).toBe(true)
    expect(api.workContexts.discardDraft).not.toHaveBeenCalled()
    drafts.leave()
    await vi.waitFor(() => expect(api.workContexts.discardDraft).toHaveBeenCalledTimes(1))
  })
})
