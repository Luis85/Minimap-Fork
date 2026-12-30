import { computed, onScopeDispose, ref, shallowReactive, shallowRef, watch, type InjectionKey } from 'vue'
import type { PaneId } from '../../../shared/pane'
import { useEditingStore } from '../stores/editing'
import { useLeaveGuardsStore } from '../stores/leave-guards'
import { m } from './use-i18n'
import type { SessionId } from '../../../shared/brands'
import type { InferOutput } from 'valibot'
import type { conversation } from '../../../shared/contract/native'
import type { SavedDraft } from '../../../shared/sessions/native-draft'
import { useDomEvent } from './use-dom-event'
import { api } from '../app/api'
import { useNativeChatStore } from '../stores/native-chat'
import {
  draftContent,
  mergeWaiting,
  restoreDraft,
  restoreComposer,
  snapshotDraft,
  type QueueNotice
} from '../sessions/native-draft'
import { readInTime } from '../util/timer'

const CONFLICT_WAIT_MS = 10_000
type History = InferOutput<typeof conversation>['history']

// Die Oberfläche wartet mit dem Schreiben auf den ersten Stand dieser Session.
// Ein zweites Fenster darf einen inzwischen weitergeschriebenen Entwurf nicht überschreiben.
export function useNativeDraft(sessionId: SessionId, pane: PaneId | undefined, resetPlan: (history: History) => void) {
  const store = useNativeChatStore()
  const draft = store.draftFor(sessionId)
  const unsaved = ref(false)
  const conflict = shallowRef<SavedDraft>()
  const readingConflict = ref(false)
  const editing = useEditingStore()
  let discarded: string | undefined
  const content = () => draftContent(snapshotDraft(draft))
  // Ein aus Markdown vorbereiteter Auftrag liegt bereits vor dem Mounten im Store,
  // ist aber erst nach der ersten bestätigten Sicherung dauerhaft.
  let saved = draft.review ? undefined : draftContent(snapshotDraft(draft))
  let ready = false
  let dirty = false
  let rejected = false
  let writing: string | undefined
  let saving: Promise<void> | undefined
  let disposed = false
  let revision: string | null = null
  let previous: SavedDraft['items'] = []
  let planHistory: History = []
  const sent = shallowReactive(new Set<string>())
  const accepted = new Set<string>()
  const waiting = computed(
    () => conflict.value && mergeWaiting(draft.queue.items, previous, conflict.value.items, sent)
  )
  let timer: ReturnType<typeof setTimeout> | undefined

  function flush(): Promise<void> | undefined {
    if (saving) return saving
    if (!dirty || !ready || conflict.value) return
    saving = writeDraft().finally(() => {
      saving = undefined
      writing = undefined
      if (dirty) void flush()
    })
    return saving
  }
  async function commit() {
    if (!ready || disposed || conflict.value) return false
    // Nach einer abgewiesenen Revision braucht es einen ausdrücklichen neuen Versuch.
    if (!saving) rejected = false
    schedule()
    await flush()
    while (saving) await saving
    return !disposed && !unsaved.value && !conflict.value && content() === saved
  }
  async function writeDraft() {
    clearTimeout(timer)
    dirty = false
    const data = { ...snapshotDraft(draft), revision: crypto.randomUUID() }
    writing = draftContent(data)
    try {
      const result = await store.saveDraft({ sessionId, previous: revision, draft: data })
      unsaved.value = 'reason' in result
      if ('reason' in result) {
        if (result.reason === 'busy') {
          // Auch nach einer Rücknahme ist die frühere Fassung nicht mehr gesichert.
          saved = undefined
          rejected = true
          writing = undefined
          dirty = false
          clearTimeout(timer)
          if (!disposed) await refreshConflict()
        }
      } else {
        revision = data.revision
        previous = data.items
        saved = writing
      }
    } catch {
      unsaved.value = true
    }
  }
  async function refreshConflict() {
    // „busy“ bestätigt bereits eine fremde Fassung. Der alte Sendeklick darf
    // nicht zwischen dieser Antwort und dem Lesen des fremden Textes starten.
    readingConflict.value = true
    try {
      const result = await readInTime(() => api.native.snapshot(sessionId), CONFLICT_WAIT_MS)
      if (!result || 'reason' in result || result.value.observing || disposed) return
      const stored = result.value.draft
      if (!stored || stored.revision === revision) return
      historyOf(stored, result.value.history)
      // Die fremde Revision gilt erst, nachdem der Nutzer den Konflikt entschieden hat.
      conflict.value = stored
    } finally {
      readingConflict.value = false
    }
  }
  function historyOf(data: SavedDraft, history: History) {
    accepted.clear()
    for (const turn of history) {
      sent.add(turn.commandId)
      if (turn.prompt === data.text && turn.events.some((e) => e.kind === 'started')) accepted.add(turn.commandId)
    }
    planHistory = history.filter((turn) => turn.commandId === data.plan?.commandId)
  }
  function baseline(data: SavedDraft) {
    rejected = false
    revision = data.revision
    previous = data.items
    saved = draftContent({ ...data, items: data.items.filter((item) => !sent.has(item.id)) })
  }
  function restore(data: SavedDraft | undefined, history: History) {
    if (ready || disposed) return
    if (data) {
      historyOf(data, history)
      const merged = mergeWaiting(draft.queue.items, [], data.items, sent)
      if (!merged.items || restoreDraft(draft, data, sent, accepted)) conflict.value = data
      else baseline(data)
    }
    ready = true
    schedule()
  }
  function choose(useStored: boolean) {
    const stored = conflict.value
    const items = waiting.value?.items
    if (!stored || !items || draft.queue.sending) return
    const queue = draft.queue
    if (queue.items[0]?.id !== items[0]?.id) queue.failed = false
    queue.items = items
    queue.waiting = null
    if (useStored) {
      delete draft.review
      restoreComposer(draft, stored, accepted)
    }
    if (useStored || (!draft.plan && !draft.planning)) {
      draft.plan = stored.plan
      draft.planning = !!stored.planning && !stored.plan
      resetPlan(planHistory)
    }
    baseline(stored)
    planHistory = []
    conflict.value = undefined
    schedule()
  }
  function needsSave() {
    return !!saving || !!conflict.value || unsaved.value || ((ready || !!draft.review) && content() !== saved)
  }
  async function confirmLeave() {
    while (needsSave()) {
      if (await commit()) return true
      const before = content()
      const choice = await editing.ask(draftQuestion(!!conflict.value))
      if (choice === 'cancel') return false
      if (choice === 'discard' && before === content()) {
        discarded = before
        clearTimeout(timer)
        return true
      }
    }
    return true
  }
  if (pane) {
    const guards = useLeaveGuardsStore()
    guards.registerLeaveGuard(pane, confirmLeave, needsSave)
    onScopeDispose(() => guards.unregisterLeaveGuard(pane, confirmLeave))
  } else onScopeDispose(editing.addLeaveCheck(confirmLeave, needsSave))

  onScopeDispose(editing.onStay(() => (discarded = undefined)))

  function schedule() {
    discarded = undefined
    // Auch nach der Lesefrist darf eine späte Startantwort die abgewiesene
    // Revision nicht erneut schreiben und damit die Bedienung wieder sperren.
    if (rejected) return
    // Zwei Schließversuche während derselben Sicherung schreiben diese nur einmal.
    dirty = content() !== (writing ?? saved)
    if (!dirty && !saving && !conflict.value) unsaved.value = false
    clearTimeout(timer)
    if (dirty && ready && !conflict.value) timer = setTimeout(() => void flush(), 180)
  }
  watch(() => snapshotDraft(draft), schedule)
  function leave() {
    if (discarded === content()) {
      if (disposed) store.discardDraft(sessionId)
      return
    }
    schedule()
    clearTimeout(timer)
    void flush()
  }
  useDomEvent('window', 'pagehide', leave)
  onScopeDispose(() => {
    disposed = true
    leave()
  })
  function remember(history: History) {
    if (!conflict.value && !readingConflict.value) return
    for (const turn of history) sent.add(turn.commandId)
  }
  return {
    restore,
    remember,
    unsaved,
    conflict,
    readingConflict,
    choose,
    commit,
    notice: () => waiting.value?.notice
  }
}

function draftQuestion(conflict: boolean) {
  const text = m().nativeChat.queue
  return {
    message: text.leaveUnsaved,
    detail: conflict ? text.conflict : text.leaveDetail,
    choices: [
      ...(!conflict ? [{ id: 'retry', label: text.saveAgain }] : []),
      { id: 'cancel', label: text.returnToDraft },
      { id: 'discard', label: text.discardChanges }
    ],
    defaultId: 'cancel',
    cancelId: 'cancel'
  }
}

export const queueActions: InjectionKey<{
  send(): void
  steer(): Promise<boolean>
  available: () => boolean
  unsaved: () => boolean
  retryDraft: () => Promise<boolean>
  conflict: () => boolean
  notice: () => QueueNotice | undefined
  choose: (stored: boolean) => void
}> = Symbol()
