import { onScopeDispose, ref, shallowRef, watch } from 'vue'
import type { SessionId } from '../../../shared/brands'
import type { SavedDraft } from '../../../shared/sessions/native-draft'
import { useDomEvent } from './use-dom-event'
import { api } from '../app/api'
import { useNativeChatStore } from '../stores/native-chat'
import { draftContent, restoreDraft, restoreComposer, snapshotDraft } from '../sessions/native-draft'

// Die Oberfläche wartet mit dem Schreiben auf den ersten Stand dieser Session.
// Ein zweites Fenster darf einen inzwischen weitergeschriebenen Entwurf nicht überschreiben.
export function useNativeDraft(sessionId: SessionId) {
  const store = useNativeChatStore()
  const draft = store.draftFor(sessionId)
  const unsaved = ref(false)
  const conflict = shallowRef<SavedDraft>()
  // Ein aus Markdown vorbereiteter Auftrag liegt bereits vor dem Mounten im Store,
  // ist aber erst nach der ersten bestätigten Sicherung dauerhaft.
  let saved = draft.review ? undefined : draftContent(snapshotDraft(draft))
  let ready = false
  let dirty = false
  let saving: Promise<void> | undefined
  let disposed = false
  let revision: string | null = null
  const accepted = new Set<string>()
  let timer: ReturnType<typeof setTimeout> | undefined

  function flush(): Promise<void> | undefined {
    if (saving) return saving
    if (!dirty || !ready || conflict.value) return
    saving = writeDraft().finally(() => {
      saving = undefined
      if (dirty) void flush()
    })
    return saving
  }
  async function commit() {
    if (!ready || disposed || conflict.value) return false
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
      if ('reason' in result) {
        if (result.reason === 'busy' && !disposed) await refreshConflict()
      } else {
        revision = data.revision
        saved = draftContent(data)
      }
    } catch {
      unsaved.value = true
    }
  }
  async function refreshConflict() {
    const result = await api.native.snapshot(sessionId)
    if ('reason' in result || result.value.observing || disposed) return
    const stored = result.value.draft
    if (!stored || stored.revision === revision) return
    revision = stored.revision
    saved = draftContent(stored)
    conflict.value = stored
  }
  function restore(
    data: SavedDraft | undefined,
    history: { commandId: string; prompt: string; events: { kind: string }[] }[]
  ) {
    if (ready || disposed) return
    if (data) {
      const sent = new Set(history.map((item) => item.commandId))
      for (const turn of history)
        if (turn.prompt === data.text && turn.events.some((e) => e.kind === 'started')) accepted.add(turn.commandId)
      saved = draftContent({ ...data, items: data.items.filter((item) => !sent.has(item.id)) })
      if (restoreDraft(draft, data, sent, accepted)) conflict.value = data
    }
    revision = data?.revision ?? null
    ready = true
    schedule()
  }
  function choose(useStored: boolean) {
    if (!conflict.value) return
    if (useStored) {
      unsaved.value = false
      delete draft.review
      restoreComposer(draft, conflict.value, accepted)
    }
    conflict.value = undefined
    schedule()
  }
  function schedule() {
    dirty = !!saving || draftContent(snapshotDraft(draft)) !== saved
    clearTimeout(timer)
    if (dirty && ready && !conflict.value) timer = setTimeout(() => void flush(), 180)
  }
  watch(() => snapshotDraft(draft), schedule)
  function leave() {
    schedule()
    clearTimeout(timer)
    void flush()
  }
  useDomEvent('window', 'pagehide', leave)
  onScopeDispose(() => {
    disposed = true
    leave()
  })
  return { restore, unsaved, conflict, choose, commit }
}
