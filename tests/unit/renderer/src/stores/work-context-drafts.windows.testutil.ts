/**
 * Zwei Fenster am selben Arbeitsstand, vom Store bis zum echten Bestand in SQLite, für Tests der Entwürfe
 * (native-agent-sessions/105 und 118). Braucht `vi.useFakeTimers()`.
 */
import { createPinia, setActivePinia } from 'pinia'
import { expect, vi } from 'vitest'
import { contract } from '@src/shared/contract'
import { DRAFT_DELAY_MS, useWorkContextDraftsStore } from '@src/renderer/src/stores/work-context-drafts'
import { workContextStock } from '@tests/support/work-context-stock'
import { fakeApi } from '../../../api-module'

const { workContexts } = contract

/** Ein neuer Eintrag mit eigener ID. */
export const added = (text: string) =>
  ({ kind: 'add', entry: { id: crypto.randomUUID(), section: 'notes', text } }) as const
/** Lässt die Pause vergehen, nach der ein Entwurf gesichert wird. */
export const saved = () => vi.advanceTimersByTimeAsync(DRAFT_DELAY_MS)

export function openWindow() {
  setActivePinia(createPinia())
  return useWorkContextDraftsStore()
}
export type Drafts = ReturnType<typeof openWindow>

/** Zwei Fenster am selben Stand; `rows` und `entries` sagen, welche Texte wo stehen. */
export async function twoWindows() {
  const { id, store, projectId, provenance, rows, current } = await workContextStock()
  const api = fakeApi()
  api.answer(workContexts.read, () => store.read(projectId, id))
  api.answer(workContexts.drafts, () => store.drafts(projectId, id))
  /** Die Antwort des Bestands auf ein Sichern, solange ein Test keine andere setzt. */
  const save = ({ draft }: Parameters<typeof api.workContexts.saveDraft>[0]) => store.saveDraft(projectId, id, draft)
  api.answer(workContexts.saveDraft, save)
  api.answer(workContexts.discardDraft, ({ draftId, draftSaved }) =>
    store.discardDraft(projectId, id, draftId, draftSaved)
  )
  /** Ebenso auf eine Bestätigung. */
  const confirm = ({ id: _id, ...change }: Parameters<typeof api.workContexts.update>[0]) =>
    store.update(projectId, id, { ...change, provenance })
  api.answer(workContexts.update, confirm)
  const adopt = async (drafts: Drafts) => {
    const [row] = (await drafts.loadStored(id)) ?? []
    expect(await drafts.adopt(id, row!.id)).toBe(true)
  }
  const texts = async () =>
    (await rows()).map(({ changes }) => changes.map((change) => (change.kind === 'add' ? change.entry.text : '')))
  const entries = async () => (await current()).entries.map(({ text }) => text)
  return { id, api, save, confirm, first: openWindow(), second: openWindow(), adopt, texts, entries }
}

export async function close(drafts: Drafts) {
  expect(await drafts.confirmLeave()).toBe(true)
  drafts.leave()
  await vi.advanceTimersByTimeAsync(0)
}

type World = Pick<Awaited<ReturnType<typeof twoWindows>>, 'api' | 'save'>

/** Hält die nächste Antwort auf ein Sichern zurück, bis das Ergebnis gerufen wird; der Bestand schreibt sofort. */
export function delaySave({ api, save }: World) {
  let arrive = () => {}
  api.answer(workContexts.saveDraft, async (request) => {
    api.answer(workContexts.saveDraft, save)
    const reply = await save(request)
    return new Promise((resolve) => (arrive = () => resolve(reply)))
  })
  return async () => {
    arrive()
    await vi.advanceTimersByTimeAsync(0)
  }
}

/** Die Seite ist zu Ende: Was sie noch schickt, kommt an, aber keine Antwort erreicht sie mehr. */
export function endPage({ api, save }: World, drafts: Drafts) {
  api.answer(workContexts.saveDraft, (request) => {
    void save(request)
    return new Promise(() => undefined)
  })
  vi.mocked(api.workContexts.saveDraft).mockClear()
  drafts.leave()
  return vi.advanceTimersByTimeAsync(0)
}
