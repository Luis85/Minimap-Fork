/** Eine späte Sicherungsantwort gilt nur, solange der Entwurf durchgehend offen war. */
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, expect, it, vi } from 'vitest'
import { deferred } from '@tests/support/deferred'
import { useFakeApi } from '@tests/unit/api-module'
import { createFakeApi } from '@tests/unit/fake-api'
import { settle } from '@tests/unit/renderer/src/frame/leave-probe.testutil'
import { contract } from '@src/shared/contract'
import type { WorkContextDraftState } from '@src/shared/work-contexts/entries'
import type { WorkContextAccess } from '@src/shared/work-contexts/model'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import { DRAFT_DELAY_MS, useWorkContextDraftsStore } from '@src/renderer/src/stores/work-context-drafts'
import { otherDrafts } from '@src/renderer/src/work-contexts/editor'

const id = crypto.randomUUID()
const stored = {
  id: crypto.randomUUID(),
  base: 1,
  titleBase: 1,
  operationId: crypto.randomUUID(),
  title: 'Alt',
  changes: [],
  saved: 0
}
const requests = contract.workContexts

beforeEach(() => {
  vi.useFakeTimers()
  setActivePinia(createPinia())
  return () => {
    vi.useRealTimers()
  }
})

async function pendingSave(serial: boolean) {
  const api = useFakeApi(createFakeApi())
  const drafts = useWorkContextDraftsStore()
  api.answer(requests.drafts, () => ({ value: [stored] }))
  await drafts.restore(id)

  // Entweder nur die Antworten aufhalten oder alle Aufträge vor dem Schreiben anstellen.
  // Im zweiten Fall erreicht jede Antwort den Store vor Ausführung des nächsten Auftrags.
  const release = deferred<void>()
  let queue = release.promise
  function request<T>(run: () => T) {
    if (!serial) {
      const result = run()
      return release.promise.then(() => result)
    }
    const reply = queue.then(run)
    queue = reply.then(settle)
    return reply
  }

  let rows: WorkContextDraftState[] = [stored]
  api.answer(requests.drafts, () => request(() => ({ value: rows })))
  api.answer(requests.saveDraft, ({ draft: { known, ...draft } }) =>
    request(() => {
      const value = { ...draft, saved: (known ?? 0) + 1 }
      rows = [value]
      return { value }
    })
  )
  api.answer(requests.discardDraft, ({ draftId, known }) =>
    request<WorkContextAccess<true>>(() => {
      const row = rows.find((item) => item.id === draftId)
      if (row && known !== undefined && known !== row.saved) return { reason: 'stale' }
      rows = rows.filter((item) => item !== row)
      return { value: true }
    })
  )

  drafts.rename(id, 1, 'Zwischenstand')
  await vi.advanceTimersByTimeAsync(DRAFT_DELAY_MS)
  expect(api.workContexts.saveDraft).toHaveBeenCalledWith({
    id,
    draft: expect.objectContaining({ id: stored.id, known: 0, title: 'Zwischenstand' })
  })
  drafts.rename(id, 1, 'Verworfen')
  return { api, drafts, release, rows: () => rows }
}

it.each(['im Editor', 'bei der Rückfrage', 'bei serieller Verarbeitung'])(
  'erhält den Zwischenstand beim Verwerfen der erneut übernommenen Fassung %s',
  async (when) => {
    const serial = when === 'bei serieller Verarbeitung'
    const { api, drafts, release, rows } = await pendingSave(serial)
    const first = drafts.discard(id, drafts.drafts[id])
    // Der Editor lädt erst nach der Antwort neu. Bis dahin steht „Alt“ wieder zur Auswahl.
    expect(otherDrafts(drafts.storedDrafts[id]!, drafts.drafts[id]?.id)).toEqual([stored])
    const selecting = drafts.adopt(id, stored.id)
    expect(drafts.drafts[id]?.title).toBe('Alt')
    expect(rows()[0]?.saved).toBe(serial ? 0 : 1)
    release.resolve()
    expect(await first).toBe(false)
    await drafts.loadStored(id)
    expect(await selecting).toBe(true)
    expect(drafts.drafts[id]?.title).toBe('Alt')
    const saved = { ...stored, title: 'Zwischenstand', saved: 1 }
    expect(rows()).toEqual([saved])

    if (when === 'bei der Rückfrage') {
      api.answer(requests.saveDraft, () => ({ reason: 'storage' }))
      drafts.rename(id, 1, 'Neuer Versuch')
      const closing = drafts.confirmLeave()
      await settle()
      const editing = useEditingStore()
      expect(editing.asking).toBeDefined()
      editing.asking!.resolve('discard')
      expect(await closing).toBe(true)
      expect(api.workContexts.discardDraft).toHaveBeenCalledOnce()
      drafts.leave()
    } else await drafts.discard(id, drafts.drafts[id])

    const discard = { id, draftId: stored.id, known: 0 }
    const orders = api.workContexts.discardDraft.mock.calls.map(([input]) => input)
    expect({ orders, rows: await drafts.loadStored(id) }).toEqual({ orders: [discard, discard], rows: [saved] })
  }
)

it('sichert bei fortlaufender Eingabe mit dem inzwischen bestätigten Sicherungsstand weiter', async () => {
  const { api, drafts, release } = await pendingSave(true)
  release.resolve()
  await settle()
  expect(await drafts.persist(id)).toBe(true)
  expect(api.workContexts.saveDraft).toHaveBeenLastCalledWith({
    id,
    draft: expect.objectContaining({ id: stored.id, known: 1, title: 'Verworfen' })
  })
  expect(await drafts.loadStored(id)).toEqual([{ ...stored, title: 'Verworfen', saved: 2 }])
})
