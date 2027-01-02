import { readInTime } from '../util/timer'
import { api } from '../app/api'
import { prPromptQueue } from './pr-prompt-queue'

export interface PrPrompt {
  prompt: string
  busy: boolean
  error?:
    | 'context'
    | 'create'
    | 'session'
    | 'checkout'
    | 'unknown'
    | 'conflict'
    | 'agent'
    | 'draftRead'
    | 'promptChanged'
    | 'draftConflict'
    | 'alreadySent'
    | 'dispatchUnclear'
    | undefined
  composer: string
  revision?: string
  savedPrompt?: string
  unclearPrompt?: string
}

/** Nach einem Schreibfehler gehört die geladene Fassung nicht zur neuen Eingabe. */
export function savedRevision(draft: PrPrompt) {
  return draft.savedPrompt?.trim() === draft.prompt.trim() ? draft.revision : undefined
}

function combine(saved: string, input: string) {
  if (input.includes(saved.trim())) return input
  if (saved.includes(input.trim())) return saved
  return saved + '\n\n' + input
}

export function prPrompts() {
  const { restorePrompt, savePrompt } = prPromptQueue(readPrompt, writePrompt)
  async function readSaved(draft: PrPrompt) {
    const saved = await readInTime(() => api.native.composerDraft({ composer: draft.composer }), 10_000)
    if (!saved || 'reason' in saved) {
      draft.error = 'draftRead'
      return
    }
    if (draft.error === 'draftRead') draft.error = undefined
    return saved
  }
  async function readPrompt(draft: PrPrompt) {
    if (draft.revision) return true
    const saved = await readSaved(draft)
    if (!saved) return false
    if (saved.value) {
      const text = saved.value.text
      if (saved.value.dispatchUnclear) warnUnclear(draft, text)
      draft.savedPrompt = text
      if (!saved.value.dispatchUnclear || !draft.prompt.trim()) draft.prompt = combine(text, draft.prompt)
      draft.revision = saved.value.revision
    }
    return true
  }
  function warnUnclear(draft: PrPrompt, text: string) {
    draft.unclearPrompt = text
    draft.error = 'dispatchUnclear'
    return false
  }
  async function stillPresent(draft: PrPrompt, text: string) {
    // Ein zuvor gescheitertes Löschen holt der Kern erst bei der nächsten Abfrage nach.
    const current = await readSaved(draft)
    if (!current || draft.prompt !== text) return false
    if (!current.value) draft.error = 'alreadySent'
    else if (current.value.revision !== draft.revision) draft.error = 'draftConflict'
    else if (current.value.dispatchUnclear) return warnUnclear(draft, text)
    else return true
    return false
  }
  async function storePrompt(draft: PrPrompt, text: string, revision: string) {
    const { composer, revision: previous } = draft
    const value = { revision, text, quote: '', items: [], references: [] }
    const write = (base: string | null) =>
      api.native.composerDraft({ composer, change: { previous: base, draft: value } })
    const saved = await write(previous ?? null)
    if ('reason' in saved && saved.reason === 'busy' && previous) {
      // Der Kern kann beim Start die geladene Fassung entfernt haben. Nur neue
      // Eingabe einmal sichern, und nur solange der Platz wirklich leer ist.
      const current = await readSaved(draft)
      if (!current) return
      if (current.value || draft.prompt !== text) return saved
      return write(null)
    }
    return saved
  }
  async function writePrompt(draft: PrPrompt, submitting: boolean) {
    const text = draft.prompt
    if (draft.unclearPrompt?.trim() === text.trim()) return warnUnclear(draft, text)
    // Ein unveränderter Auftrag behält seine Kennung bis zum Öffnen. Nur so erkennt
    // der Kern dieselbe Übergabe auch zwischen der letzten Abfrage und dem Start.
    if (draft.savedPrompt?.trim() === text.trim()) return !submitting || stillPresent(draft, text)
    const revision = crypto.randomUUID()
    const saved = await storePrompt(draft, text, revision)
    if (!saved) return false
    // Der Start hat einen eigenen dauerhaften Beleg. Eine konkurrierende Fassung bleibt gesperrt.
    if ('reason' in saved) {
      if (saved.reason === 'busy') draft.error = 'draftConflict'
      return submitting && saved.reason === 'storage' && draft.prompt === text
    }
    if (draft.error === 'draftConflict' || draft.error === 'alreadySent' || draft.error === 'dispatchUnclear')
      draft.error = undefined
    draft.revision = revision
    draft.savedPrompt = text
    return draft.prompt === text
  }
  return { restorePrompt, savePrompt, warnUnclear }
}
