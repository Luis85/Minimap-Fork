import { ref, type ShallowRef } from 'vue'
import type { CommentDraft } from '../../../shared/browser'
import { useDialogsStore } from '../stores/dialogs'
import { m } from './use-i18n'

/** Beim Verwerfen bleibt der Editor bis zur Bestätigung offen. Änderungen der Tabs
 * warten darauf, damit sie den alten Entwurf nicht wieder in die App-Daten schreiben. */
export function createDraftPersistence(
  draft: ShallowRef<CommentDraft | null>,
  save: (draft: CommentDraft | null) => Promise<boolean>
) {
  const unsaved = ref(false)
  let generation = 0
  let removing: Promise<boolean> | undefined

  async function persist(): Promise<boolean> {
    const current = ++generation
    if (removing) await removing
    if (current !== generation) return false
    const saved = await save(draft.value).catch(() => false)
    if (current === generation) unsaved.value = !saved && !!draft.value
    return saved
  }

  async function discardDraft(): Promise<boolean> {
    const current = draft.value
    if (!current || removing) return false
    generation++
    const pending = save(null).catch(() => false)
    removing = pending
    const saved = await pending
    if (removing !== pending) return false
    removing = undefined
    if (!saved || draft.value !== current) return false
    draft.value = null
    unsaved.value = false
    return true
  }

  function resetPersistence(): void {
    generation++
    removing = undefined
    unsaved.value = false
  }

  /** Erst die bestätigte Fassung darf den Tab verlassen. Bei späterer Eingabe erneut sichern. */
  async function protectDraft(): Promise<boolean> {
    while (draft.value) {
      const current = draft.value
      const saved = await persist()
      if (!draft.value) return false
      if (current !== draft.value) continue
      if (saved) return true
      if (!(await useDialogsStore().confirm(m().browser.draftFailure))) return false
    }
    return true
  }

  return { unsaved, persist, protectDraft, discardDraft, resetPersistence }
}
