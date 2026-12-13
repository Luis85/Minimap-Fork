import { onScopeDispose, ref, shallowRef, watch } from 'vue'
import type { SessionId } from '../../../shared/brands'
import type { SavedDraft } from '../../../shared/sessions/native-draft'
import { useDomEvent } from './use-dom-event'
import { useNativeChatStore } from '../stores/native-chat'
import { draftContent, restoreDraft, restoreComposer, snapshotDraft } from '../sessions/native-draft'

// Die Oberfläche wartet mit dem Schreiben auf den ersten Stand dieser Session.
// Ein zweites Fenster darf einen inzwischen weitergeschriebenen Entwurf nicht überschreiben.
export function useNativeDraft(sessionId: SessionId) {
  const store = useNativeChatStore()
  const draft = store.draftFor(sessionId)
  const unsaved = ref(false)
  const conflict = shallowRef<SavedDraft>()
  let saved = draftContent(snapshotDraft(draft))
  let ready = false
  let dirty = false
  let saving: Promise<void> | undefined
  let disposed = false
  let revision: string | null = null
  let timer: ReturnType<typeof setTimeout> | undefined

  function flush(): Promise<void> | undefined {
    if (saving) return saving
    if (!dirty || !ready || conflict.value || draft.review) return
    saving = writeDraft().finally(() => {
      saving = undefined
      if (dirty) void flush()
    })
    return saving
  }
  async function commit() {
    if (!ready || disposed || conflict.value || draft.review) return false
    schedule()
    await flush()
    if (saving) await saving
    return !disposed && !unsaved.value && !conflict.value
  }
  async function writeDraft() {
    clearTimeout(timer)
    dirty = false
    const data = { ...snapshotDraft(draft), revision: crypto.randomUUID() }
    try {
      const result = await store.saveDraft({ sessionId, previous: revision, draft: data })
      unsaved.value = 'reason' in result
      if (!unsaved.value) {
        revision = data.revision
        saved = draftContent(data)
      }
    } catch {
      unsaved.value = true
    }
  }
  function restore(data: SavedDraft | undefined, history: { commandId: string }[]) {
    if (ready || disposed) return
    if (data) {
      const sent = new Set(history.map((item) => item.commandId))
      saved = draftContent({ ...data, items: data.items.filter((item) => !sent.has(item.id)) })
      if (restoreDraft(draft, data, sent)) conflict.value = data
    }
    revision = data?.revision ?? null
    ready = true
    schedule()
  }
  function choose(useStored: boolean) {
    if (!conflict.value) return
    if (useStored) {
      delete draft.review
      restoreComposer(draft, conflict.value)
    }
    conflict.value = undefined
    schedule()
  }
  function schedule() {
    // Ein Review darf nach einem Neustart nicht ohne seine flüchtige Versionsprüfung senden.
    dirty = !draft.review && (!!saving || draftContent(snapshotDraft(draft)) !== saved)
    clearTimeout(timer)
    if (dirty && ready && !conflict.value) timer = setTimeout(() => void flush(), 180)
  }
  watch(() => (draft.review ? undefined : snapshotDraft(draft)), schedule)
  useDomEvent('window', 'pagehide', () => void flush())
  onScopeDispose(() => {
    disposed = true
    clearTimeout(timer)
    void flush()
  })
  return { restore, unsaved, conflict, choose, commit }
}
