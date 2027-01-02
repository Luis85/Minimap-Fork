import { expect, it, vi } from 'vitest'
import { contract } from '@src/shared/contract'
import type { SavedDraft } from '@src/shared/sessions/native-draft'
import { fields, setup } from './pr-drafts.testutil'

const original: SavedDraft = { text: 'Erster Auftrag', revision: 'alt', quote: '', items: [], references: [] }

/** Das neue Fenster liest den Text, bevor der erste Start bestätigt wird. */
async function reloaded() {
  const { api, store, draft } = setup()
  draft.prompt = ''
  let row: SavedDraft | null = original
  api.answer(contract.native.composerDraft, ({ change, clear }) => {
    if (clear === row?.revision) row = null
    if (change) {
      if (change.previous !== (row?.revision ?? null)) return { reason: 'busy' }
      row = change.draft
    }
    return { value: row }
  })
  await store.restorePrompt(draft)
  expect(draft.prompt).toBe(original.text)
  const replace = (next: SavedDraft | null) => {
    row = next
  }
  return { api, store, draft, replace, saved: () => row }
}

async function autosave({ store, draft }: Awaited<ReturnType<typeof reloaded>>) {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  try {
    store.autosave(draft)
    await vi.advanceTimersByTimeAsync(500)
  } finally {
    vi.useRealTimers()
  }
}

it('sichert den neuen Text auch wenn der bestätigte Start die geladene Fassung inzwischen entfernt hat', async () => {
  const state = await reloaded()
  state.replace(null)
  state.draft.prompt = 'Neue Eingabe'
  await autosave(state)
  expect(state.saved()).toMatchObject({ text: 'Neue Eingabe', revision: state.draft.revision })
  expect(state.draft.error).toBeUndefined()
})

it('sendet nach dem Neuladen einen neuen Text auch ohne vorherige automatische Sicherung', async () => {
  const { api, draft, store, replace } = await reloaded()
  replace(null)
  draft.prompt = 'Neue Eingabe'
  expect(await store.submit('new:', { fields })).toBeDefined()
  expect(api.native.start).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ prompt: draft.prompt }))
})

it('überschreibt beim bloßen Wiederherstellen nicht die Revision und sendet den entfernten Text nie erneut', async () => {
  const state = await reloaded()
  await autosave(state)
  expect(state.saved()).toEqual(original)
  state.replace(null)
  for (const text of [original.text, original.text + ' ']) {
    state.draft.prompt = text
    await state.store.submit('new:', { fields })
    expect(state.api.native.open).not.toHaveBeenCalled()
    expect(state.saved()).toBeNull()
  }
})

it('behält bei einer konkurrierenden Fassung beide Texte getrennt und sendet nichts', async () => {
  const { api, store, draft, replace, saved } = await reloaded()
  const other = { ...original, revision: 'fremd', text: 'Anderer Kern' }
  replace(other)
  draft.prompt = 'Eigener Text'
  await store.submit('new:', { fields })
  expect(draft).toMatchObject({ prompt: 'Eigener Text', error: 'draftConflict' })
  expect(saved()).toEqual(other)
  expect(api.native.open).not.toHaveBeenCalled()
  replace(null)
  expect(await store.submit('new:', { fields })).toBeDefined()
  expect(api.native.start).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ prompt: 'Eigener Text' }))
})

it('erhält bei Textänderung während des Nachlesens den neuen Text und schreibt nichts zurück', async () => {
  const { api, store, draft } = await reloaded()
  draft.prompt = 'Erste Änderung'
  api.answer(contract.native.composerDraft, ({ change }) => {
    if (change) return { reason: 'busy' }
    draft.prompt = 'Zweite Änderung'
    return { value: null }
  })
  await store.submit('new:', { fields })
  expect(draft.prompt).toBe('Zweite Änderung')
  expect(api.native.open).not.toHaveBeenCalled()
})

it('mischt beim erneuten Öffnen nach einem Schreibkonflikt keinen fremden Text in die Eingabe', async () => {
  const { api, store, draft } = setup()
  draft.prompt = ''
  await store.restorePrompt(draft)
  draft.prompt = 'Meine neue Eingabe'
  api.answer(contract.native.composerDraft, ({ change }) => (change ? { reason: 'busy' } : { value: original }))
  await store.submit('new:', { fields })
  await store.restorePrompt(draft)
  expect(draft.prompt).toBe('Meine neue Eingabe')
  expect(draft.revision).toBeUndefined()
  expect(api.native.open).not.toHaveBeenCalled()
})

it('erhält bei Eingabe während der ersten Abfrage den eigenen Text, ohne die fremde Revision zu übernehmen', async () => {
  const { api, store, draft } = setup()
  draft.prompt = ''
  api.answer(contract.native.composerDraft, () => {
    draft.prompt = 'Meine Eingabe'
    return { value: original }
  })
  await store.restorePrompt(draft)
  expect(draft.prompt).toBe('Meine Eingabe')
  expect(draft.revision).toBeUndefined()
})

it('startet den unveränderten alten Text auch bei späterem Speicherfehler nicht', async () => {
  const { api, store, replace } = await reloaded()
  replace(null)
  await store.submit('new:', { fields })
  api.answer(contract.native.composerDraft, () => ({ reason: 'storage' }))
  await store.submit('new:', { fields })
  expect(api.native.open).not.toHaveBeenCalled()
})

it('liest vor dem Versand einer unveränderten Fassung den nachträglichen Startbeleg', async () => {
  const { api, store } = await reloaded()
  // Nach einem Löschfehler kann erst die nächste Abfrage den bestätigten Start feststellen.
  api.answer(contract.native.composerDraft, ({ change }) => ({ value: change?.draft ?? null }))
  await store.submit('new:', { fields })
  expect(api.native.open).not.toHaveBeenCalled()
  expect(api.native.start).not.toHaveBeenCalled()
})

it('lässt einen unveränderten, noch vorhandenen Entwurf einmal absenden', async () => {
  const { api, store } = await reloaded()
  expect(await store.submit('new:', { fields })).toBeDefined()
  expect(api.native.start).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ prompt: original.text }))
})
