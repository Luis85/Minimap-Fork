import { computed, onScopeDispose, ref, shallowReactive, shallowRef, watch, type InjectionKey } from 'vue'
import type { PaneId } from '../../../shared/pane'
import type { SessionId } from '../../../shared/brands'
import type { InferOutput } from 'valibot'
import type { OutputOf } from '../../../shared/contract/define'
import type { conversation, native } from '../../../shared/contract/native'
import type { SavedDraft } from '../../../shared/sessions/native-draft'
import type { QueuePause } from '../../../shared/sessions/native-queue-pause'
import type { NativeEvent } from '../../../shared/sessions/native-session'
import { planRunning } from '../../../shared/sessions/native-plan'
import { useDomEvent } from './use-dom-event'
import { api } from '../app/api'
import { usePaneLeaveGuard } from '../stores/leave-guards'
import { useNativeChatStore } from '../stores/native-chat'
import { useNativeDraftLeave } from './use-native-draft-leave'
import { refusedReferenceCount, replaceAttempt, requireManualStart } from '../sessions/native-queue'
import { directEdit, editedId, manualStart, replacedByPause } from '../../../shared/sessions/native-queue-ids'
import { missingQueueRow, rememberQueue, savingEdits } from '../sessions/native-queue-edits'
import {
  currentAttempts,
  draftContent,
  localOrder,
  mergeWaiting,
  sentCommands,
  separateRecovery,
  restoreDraft,
  restoreComposer,
  restorePlan,
  snapshotDraft,
  type QueueNotice
} from '../sessions/native-draft'
import { readInTime } from '../util/timer'

const CONFLICT_WAIT_MS = 10_000
type Conversation = InferOutput<typeof conversation>
type History = Conversation['history']

// Die Oberfläche wartet mit dem Schreiben auf den ersten Stand dieser Session.
// Ein zweites Fenster darf einen inzwischen weitergeschriebenen Entwurf nicht überschreiben.
export function useNativeDraft(sessionId: SessionId, pane: PaneId | undefined, resetPlan: (history: History) => void) {
  const store = useNativeChatStore()
  const draft = store.draftFor(sessionId)
  const unsaved = ref(false)
  const conflict = shallowRef<SavedDraft>()
  const readingConflict = ref(false)
  const content = () => draftContent(snapshotDraft(draft))
  // Ein aus Markdown vorbereiteter Auftrag liegt bereits vor dem Mounten im Store,
  // ist aber erst nach der ersten bestätigten Sicherung dauerhaft.
  let saved = draft.review ? undefined : draftContent(snapshotDraft(draft))
  let ready = false
  let dirty = false
  let rejected = false
  let writing: { content: string; revision: string } | undefined
  let saving: Promise<void> | undefined
  let disposed = false
  let revision: string | null = null
  let previous: SavedDraft['items'] = draft.queue.confirmed?.items ?? []
  let planHistory: History = []
  let sequence = 0
  let overlap: Conversation | undefined
  const pending: NativeEvent[] = []
  const turns = shallowReactive(new Map<string, { prompt: string; provisional: boolean }>())
  const sent = computed(() => sentCommands(draft.queue.items, turns))
  const accepted = new Set<string>()
  const attempts = (rows: SavedDraft['items']) => currentAttempts(draft.queue, rows, sent.value)
  const waiting = computed(() => {
    if (!conflict.value) return
    const { queue } = draft
    const rows = attempts(conflict.value.items)
    const { items, recovery, unconfirmed } = separateRecovery(queue, rows, sent.value, turns, previous)
    const before = currentAttempts(queue, previous, sent.value, 'previous')
    const reserved = recovery.length + unconfirmed.length
    return { ...mergeWaiting(queue.items, before, items, sent.value, reserved), recovery, unconfirmed }
  })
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
  function prepareStart(item: (typeof draft.queue.items)[number], automatic: boolean) {
    if (draft.queue.failed) return prepareRetry(item)
    const known = previous.find((row) => row.id === item.id)
    // Ein anderes Fenster kann die Zeile inzwischen angehalten haben. Auch bei
    // kurzem Lauf erst das Entfernen des Vorgängers gegen die Revision sichern.
    if (automatic && known) return rejected ? Promise.resolve(false) : commit()
    // Auch beim Sofortklick auf eine bearbeitete Pause muss die neue
    // Kennung erst gegen die gespeicherte Revision bestätigt sein.
    if (manualStart(item.id) && (!known || item.edited)) return commit()
    const old = item.edited && known
    // Bei der Erstsicherung gibt es noch keine bestätigte Fassung. Erst ihre Antwort
    // entscheidet, mit welcher Kennung die inzwischen bearbeitete Nachricht starten kann.
    if (item.edited && !old && saving) return commit()
    if (!old || old.text === item.text) return
    const id = directEdit(item.id)
    if (!id) return commit()
    replaceAttempt(draft.queue, item.id, id)
    item.id = id
  }
  /** Vor einem ausdrücklichen neuen Versuch muss der Entwurf die neue Kennung tragen.
   * Sonst könnten nach einem Neustart alter Auftrag und neuer Verlauf nebeneinander stehen. */
  async function prepareRetry(item: (typeof draft.queue.items)[number]) {
    const old = item.id
    if (item.attempted && item.attempted !== old) return commit()
    const id = manualStart(old) ? editedId(old) : crypto.randomUUID()
    item.id = id
    const ok = await commit()
    if (ok || previous.some((row) => row.id === id)) replaceAttempt(draft.queue, old, id)
    else item.id = old
    return ok && draft.queue.items[0]?.id === id
  }
  async function writeDraft() {
    clearTimeout(timer)
    dirty = false
    const data = { ...snapshotDraft(draft), revision: crypto.randomUUID() }
    writing = { content: draftContent(data), revision: data.revision }
    const visible = data.items.slice(draft.queue.unconfirmed?.length ?? 0)
    const changes = savingEdits(draft.queue.items, previous, visible)
    try {
      const base = revision
      const result = await store.saveDraft({ sessionId, previous: base, draft: data })
      unsaved.value = 'reason' in result
      if ('reason' in result) {
        if (result.reason !== 'busy' || continueAfterPause(base)) return
        // Auch nach einer Rücknahme ist die frühere Fassung nicht mehr gesichert.
        saved = undefined
        rejected = true
        writing = undefined
        dirty = false
        clearTimeout(timer)
        if (!disposed && !conflict.value) await refreshConflict(base)
        return
      }
      // Eine späte Antwort darf die Grundlage eines neu geöffneten Chats nicht ersetzen.
      if ((draft.queue.confirmed?.revision ?? null) === revision) rememberQueue(draft.queue, data)
      revision = data.revision
      previous = data.items
      saved = draftContent(data)
      writing = { content: saved, revision }
      for (const { item, old, id } of changes) {
        if (item.id !== old) continue
        replaceAttempt(draft.queue, old, id)
        item.editorKey ??= old
        item.id = id
      }
    } catch {
      unsaved.value = true
    } finally {
      for (const { item } of changes) delete item.savingId
    }
  }
  /** Nur die bestätigte Pause kann während einer Sicherung die eigene Revision
   * ändern. Auch dann prüft der nächste Schreibversuch genau diese neue Fassung. */
  function continueAfterPause(base: string | null) {
    if (revision === base || conflict.value || (disposed && store.existing(sessionId) !== draft)) return false
    rejected = false
    dirty = content() !== saved
    unsaved.value = dirty
    return true
  }
  async function refreshConflict(base: string | null, commandId?: string) {
    // Nach „busy“ kann eine fremde Fassung vorliegen. Der alte Sendeklick darf
    // nicht zwischen dieser Antwort und dem Lesen des fremden Textes starten.
    readingConflict.value = true
    try {
      const result = await readInTime(() => api.native.snapshot(sessionId), CONFLICT_WAIT_MS)
      if (!result || 'reason' in result || result.value.observing || disposed) return
      const stored = result.value.draft
      if (!stored) return
      if (commandId && !replacedByPause(stored, commandId, result.value.history)) return
      departure.confirmPause(stored.revision)
      if (stored.revision === revision) {
        continueAfterPause(base)
        return
      }
      // Während des Lesens kann das Abo schon einen neueren Stand geliefert haben.
      const current = overlap && overlap.snapshot.sequence >= result.value.snapshot.sequence ? overlap : result.value
      historyOf(stored, current)
      for (const event of pending) appendToPlan(event)
      // Die fremde Revision gilt erst, nachdem der Nutzer den Konflikt entschieden hat.
      conflict.value = stored
    } finally {
      overlap = undefined
      pending.length = 0
      readingConflict.value = false
    }
  }
  function rememberTurn({ commandId, prompt, events }: History[number]) {
    // Beim Wiederöffnen kann die Antwort noch zum selben Auftrag im Store unterwegs sein.
    // Eine leere Zeile belegt dann weder den Start noch die Ablehnung.
    const { queue } = draft
    const provisional = !events.length
    if (provisional && !ready && queue.sending && queue.items[0]?.id === commandId) return
    turns.set(commandId, { prompt, provisional })
  }
  function historyOf(data: SavedDraft, { snapshot, history }: Conversation) {
    sequence = snapshot.sequence
    accepted.clear()
    for (const turn of history) {
      rememberTurn(turn)
      if (turn.prompt === data.text && turn.events.some((e) => e.kind === 'started')) accepted.add(turn.commandId)
    }
    const plan = data.plan
    const turn = planRunning(plan) && history.find((row) => row.commandId === plan?.commandId)
    planHistory = turn ? [{ ...turn, events: [...turn.events] }] : []
  }
  function append(event: NativeEvent) {
    if (!conflict.value && readingConflict.value) {
      pending.push(event)
      return
    }
    if (conflict.value) appendToPlan(event)
  }
  function appendToPlan(event: NativeEvent) {
    if (event.sequence <= sequence || !planHistory[0]) return
    sequence = event.sequence
    planHistory[0].events.push(event)
  }
  function baseline(data: SavedDraft) {
    rememberQueue(draft.queue, data)
    rejected = false
    revision = data.revision
    previous = data.items
    // Die Vergleichsfassung ist der gelesene Entwurf, auch wenn hier schon
    // „Verwerfen“ gewählt wurde und gerade diese Entfernung noch zu sichern ist.
    const { items, recovery, unconfirmed } = separateRecovery(draft.queue, data.items, sent.value, turns)
    const remaining = items.filter((item) => !sent.value.has(item.id))
    saved = draftContent({ ...data, items: [...unconfirmed, ...remaining, ...recovery] })
  }
  const ownRevision = (id: string) => id === revision || id === writing?.revision
  /** Eine eigene Sicherung während des Lesens macht die Antwort für den Entwurf zu alt. */
  function beforeRead() {
    const base = revision
    const choice = conflict.value
    return (data: SavedDraft | undefined, current: Conversation) => {
      if (disposed || base !== revision) return
      if (!ready) {
        if (departure.keepDiscard(() => restore(data, current))) schedule()
        return
      }
      // Die eigene Schreibantwort kann noch unterwegs sein. Eine offene
      // Entwurfswahl folgt dagegen der jüngsten fremden Fassung.
      if (!data || choice !== conflict.value || ownRevision(data.revision)) return
      if (!choice && !missingQueueRow(draft.queue, previous, data.items)) return
      historyOf(data, current)
      conflict.value = data
    }
  }
  function restore(data: SavedDraft | undefined, current: Conversation) {
    if (data) {
      historyOf(data, current)
      const { items, recovery, unconfirmed } = separateRecovery(draft.queue, attempts(data.items), sent.value, turns)
      draft.queue.unconfirmed = unconfirmed
      draft.queue.recovery = recovery
      if (restoreDraft(draft, { ...data, items }, accepted, sent.value)) conflict.value = data
      else {
        baseline(data)
        planHistory = []
      }
    }
    ready = true
    // Die Antwort des laufenden Starts gehört zur jüngsten Ansicht desselben Entwurfs.
    if (draft.queue.sending) draft.queue.reopened = refused
  }
  function choose(useStored: boolean) {
    const stored = conflict.value
    const choice = waiting.value
    if (!stored || !choice?.items || draft.queue.sending) return
    const { items, recovery, unconfirmed } = choice
    const queue = draft.queue
    const ordered = useStored ? items : localOrder(queue.items, items)
    const next = ordered.map((item) => {
      if (!sent.value.has(item.id)) return item
      const id = editedId(item.id, true)
      replaceAttempt(queue, item.id, id)
      return { ...item, id }
    })
    if (queue.items[0]?.id !== next[0]?.id) queue.failed = false
    queue.items = next
    queue.waiting = null
    if (useStored) {
      delete draft.review
      restoreComposer(draft, stored, accepted, 'conflict')
    }
    if (useStored || (stored.plan && !draft.plan && !draft.planning && !draft.review && !draft.mail)) {
      restorePlan(draft, stored)
      resetPlan(planHistory)
    }
    // Die Entscheidung über einen alten Text überlebt eine Kollision mit einer
    // neuen Eingabe. Entfernte oder anderswo übernommene Zeilen bleiben entfernt.
    queue.recovery = recovery
    queue.unconfirmed = unconfirmed
    baseline(stored)
    planHistory = []
    conflict.value = undefined
    schedule()
  }
  function needsSave() {
    return !!saving || !!conflict.value || unsaved.value || ((ready || !!draft.review) && content() !== saved)
  }
  const departure = useNativeDraftLeave({
    pane,
    value: draft,
    owns: () => store.existing(sessionId) === draft,
    drop: () => store.discardDraft(sessionId),
    resume: () => (disposed ? leave() : schedule()),
    content,
    needsSave,
    commit,
    conflict: () => !!conflict.value,
    disposed: () => disposed,
    onDiscard: () => clearTimeout(timer)
  })
  if (pane) usePaneLeaveGuard(pane, departure.confirmLeave, needsSave)

  function schedule() {
    departure.changed()
    // Auch nach der Lesefrist darf eine späte Startantwort die abgewiesene
    // Revision nicht erneut schreiben und damit die Bedienung wieder sperren.
    if (rejected) return
    // Zwei Schließversuche während derselben Sicherung schreiben diese nur einmal.
    dirty = content() !== (writing?.content ?? saved)
    clearTimeout(timer)
    if (conflict.value) return
    if (!dirty && !saving) unsaved.value = false
    if (dirty && ready) timer = setTimeout(() => void flush(), 180)
  }
  watch(
    () => snapshotDraft(draft),
    () => {
      if (!departure.discarded()) schedule()
    }
  )
  function leave() {
    if (departure.leave()) return
    schedule()
    clearTimeout(timer)
    void flush()
  }
  useDomEvent('window', 'pagehide', leave)
  onScopeDispose(() => {
    disposed = true
    leave()
  })
  function remember(value: Conversation) {
    if (conflict.value) {
      if (value.snapshot.sequence >= sequence) historyOf(conflict.value, value)
    } else if (readingConflict.value) {
      overlap = value
      pending.length = 0
    }
  }
  /** Der Kern hat nur die eine Kennung gesichert. Neu eingetippter Text bleibt
   * offen, eine fremde Fassung durchläuft weiterhin die normale Entwurfswahl. */
  function applyPause(commandId: string, pause?: QueuePause) {
    if (!pause || revision !== pause.previous || !previous.some((row) => row.id === commandId)) return false
    const unchanged = saved === content()
    // Die Rückfrage zum Schließen kann die Antwort so lange aufhalten, dass
    // das Nachlesen genau diese eigene Pause schon als fremde Fassung zeigt.
    if (conflict.value?.revision === pause.revision) {
      conflict.value = undefined
      rejected = false
      planHistory = []
    }
    previous = previous.map((row) => (row.id === commandId ? { ...row, id: pause.id } : row))
    revision = pause.revision
    if (draft.queue.confirmed?.revision === pause.previous) rememberQueue(draft.queue, { items: previous, revision })
    return unchanged
  }
  async function savePause() {
    // Eine abgewiesene Revision nicht von selbst wiederholen.
    if (rejected) return
    if (!disposed) await commit()
    else if (store.existing(sessionId) === draft) leave()
  }
  type Queued = (typeof draft.queue.items)[number]
  type StartReply = OutputOf<typeof native.start>
  function recordRefusal(item: Queued, commandId: string, result: StartReply) {
    // Ein noch offenes Nachlesen kann die vorläufige Zeile später erneut liefern.
    if ('refusedCommandId' in result && result.refusedCommandId === commandId) item.refusedCommandId = commandId
    const count = refusedReferenceCount(result)
    if (count === undefined && draft.queue.items[0] === item) draft.queue.failed = true
    return count
  }
  // Eine laufende Sicherung prüft die Revision bereits selbst.
  const needsConflictRead = (result: StartReply) =>
    'reason' in result && result.reason === 'busy' && !disposed && !conflict.value && !saving
  async function refused(item: Queued, commandId: string, result: StartReply) {
    const { queue } = draft
    // Beim erneuten Öffnen kann eine andere Fassung dieselbe Kennung tragen.
    if (item.id !== commandId || !queue.items.includes(item)) return
    const count = recordRefusal(item, commandId, result)
    if (count === undefined) {
      // Bei einer inzwischen angehaltenen Zeile erst die Entwurfswahl zeigen.
      if (needsConflictRead(result)) await refreshConflict(revision, commandId)
      return
    }
    // Die Anzeige gehört zur Zeile, auch wenn sie beim Tabwechsel bereits
    // unter der vom Kern bestätigten Pausenkennung zurückkommt.
    item.referenceCount = count
    // Schon während der ersten Rückfrage darf die Antwort den Text nicht
    // mitsichern. Verwerfen bleibt bis zur letzten Rückfrage wirksam.
    const pause = 'pause' in result ? result.pause : undefined
    if (departure.deferDuringQuestions(pause?.revision, () => void refused(item, commandId, result))) return
    // Ein vorgezogener Auftrag kann den Grundkontext verbrauchen. Auch nach einem
    // Neustart darf die dann passende Auswahl erst auf einen eigenen Klick hinaus.
    const save = departure.keepDiscard(() => {
      const unchanged = applyPause(commandId, pause)
      requireManualStart(queue, item, pause?.id)
      if (unchanged) saved = content()
    })
    if (save) await savePause()
  }
  return {
    beforeRead,
    refused,
    prepareStart,
    remember,
    append,
    unsaved,
    conflict,
    readingConflict,
    choose,
    commit,
    notice: () => waiting.value?.notice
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
