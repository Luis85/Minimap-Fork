import type { InferOutput } from 'valibot'
import { computed, onScopeDispose, provide, ref, shallowRef, watch, type InjectionKey } from 'vue'
import type { SessionId } from '../../../shared/brands'
import type { conversation, NativeDraft } from '../../../shared/contract/native'
import {
  applyNativeEvent,
  nativeStatus,
  type NativeEvent,
  type NativeSnapshot
} from '../../../shared/sessions/native-session'
import type { NativeReason } from '../../../shared/sessions/native-values'
import type { NativeCapabilities } from '../../../shared/sessions/native-provider'
import { contextFailure, readAttachments } from '../sessions/native-references'
import { nextOptions } from '../sessions/native-options'
import { advanceQueue, canPrepare, capture, consume, canSteer, queueReady } from '../sessions/native-queue'
import { api } from '../app/api'
import { useNativeChatStore, type Draft } from '../stores/native-chat'
import { useNativeHandoffStore } from '../stores/native-handoff'
import { useNativeDraft } from './use-native-draft'
import { useNativeStream } from './use-native-stream'

type Conversation = InferOutput<typeof conversation>

/** Vor dem ersten asynchronen Lesen festhalten. Gleichnamige Dateien können anderen Inhalt haben. */
function captureContext(draft: Draft, files: File[]) {
  const context = () => JSON.stringify([draft.quote, draft.references, draft.options])
  const initial = context()
  return () =>
    !draft.collisions.length &&
    draft.attachments.length === files.length &&
    files.every((file, i) => file === draft.attachments[i]) &&
    context() === initial
}

function confirmedRun(value: Conversation, commandId: string, latest: NativeSnapshot | undefined) {
  const state = value.snapshot
  if (state !== latest || state.phase !== 'active' || state.pending.length || state.control) return null
  return value.history.at(-1)?.commandId === commandId ? state.runId : null
}

export const queueActions: InjectionKey<{
  send(): void
  steer(): Promise<boolean>
  available: () => boolean
  unsaved: () => boolean
  conflict: () => boolean
  choose: (stored: boolean) => void
}> = Symbol()

function useConversation(sessionId: SessionId, observed: (event?: NativeEvent) => void) {
  const persisted = useNativeDraft(sessionId)
  const stream = useNativeStream(sessionId)
  const store = useNativeChatStore()
  const snapshot = shallowRef<NativeSnapshot>()
  const disconnected = ref(false)
  let disposed = false
  const backlog: NativeEvent[] = []
  let loading = false

  function reset(value: Conversation) {
    if (disposed || value.snapshot.sessionId !== sessionId || value.snapshot.sequence < (snapshot.value?.sequence ?? 0))
      return
    stream.reset(value.history)
    snapshot.value = value.snapshot
    disconnected.value = false
  }
  function apply(event: NativeEvent) {
    const state = snapshot.value
    if (!state || event.sessionId !== sessionId) return false
    if (event.sequence <= state.sequence) return true
    // Beim Start in einem anderen Fenster liefert nur der Snapshot auch die Eingabe.
    if (event.kind === 'started') return false
    const next = applyNativeEvent(state, event)
    if ('reason' in next) return false
    stream.append(event)
    snapshot.value = next
    return true
  }
  async function replay(after: number) {
    const result = await api.native.replay({ sessionId, after })
    if (disposed || 'reason' in result) return false
    if ('snapshot' in result.value) reset(result.value)
    else if (!result.value.events.every(apply)) return false
    return revision() > after
  }
  async function reload() {
    const result = await api.native.snapshot(sessionId)
    if ('reason' in result || disposed) return false
    persisted.restore(result.value.draft, result.value.history)
    reset(result.value)
    return true
  }
  const revision = () => snapshot.value?.sequence ?? 0
  async function drain() {
    // Ein Start zwischen Anmeldung und Snapshot braucht die Eingabe aus dem neueren Stand.
    while (!disposed && backlog.length) {
      const index = backlog.findIndex((event) => !apply(event))
      if (index < 0) {
        backlog.length = 0
        return true
      }
      backlog.splice(0, index)
      const before = revision()
      if (!(await reload()) || revision() <= before) return false
    }
    return true
  }
  async function sync(after?: number) {
    if (loading || disposed) return
    loading = true
    try {
      const loaded = (after !== undefined && (await replay(after))) || (await reload())
      disconnected.value = !loaded || !(await drain())
    } catch {
      disconnected.value = true
    } finally {
      loading = false
    }
  }
  const off = api.native.onUpdated(sessionId, (event) => {
    const before = revision()
    if (!loading && apply(event)) {
      if (event.sequence > before) observed(event)
      return
    }
    observed()
    backlog.push(event)
    void sync(snapshot.value?.sequence)
  })
  const stopStatus = api.native.onResynced(sessionId, (state) => {
    if (!disposed && state.sequence >= revision()) {
      observed()
      snapshot.value = state
    }
  })
  onScopeDispose(() => {
    stopStatus()
    disposed = true
    off()
    store.unsubscribe(sessionId)
  })
  void sync()
  return { ...stream, persisted, snapshot, reset, disconnected, sync }
}

export function useNativeChat(sessionId: SessionId) {
  const store = useNativeChatStore()
  const draft = store.draftFor(sessionId)
  const handoff = useNativeHandoffStore()
  const { queue } = draft
  let disposed = false
  const feed = useConversation(sessionId, observed)
  const { snapshot } = feed
  const capabilities = shallowRef<NativeCapabilities>()
  const contextProblem = ref<ReturnType<typeof contextFailure>>()
  const profileRefused = ref(false)
  const busy = ref(false)
  const refused = ref(false)
  const reason = ref<NativeReason>()
  const status = computed(() => snapshot.value && nativeStatus(snapshot.value))
  const disconnected = computed(() => feed.disconnected.value || !!feed.error.value)
  const available = () =>
    !disposed && !busy.value && !queue.sending && !disconnected.value && !feed.persisted.conflict.value
  const canSend = computed(
    () =>
      status.value === 'free' &&
      available() &&
      (!draft.review || draft.review.state === 'ready') &&
      canPrepare(draft, capabilities.value)
  )
  function pause() {
    queue.waiting = null
  }
  function observed(event?: NativeEvent) {
    if (!event || disconnected.value) return pause()
    const after = advanceQueue(queue, event)
    if (after) void sendQueued(after)
  }
  watch(
    disconnected,
    (lost) => {
      if (lost) pause()
    },
    { flush: 'sync' }
  )
  onScopeDispose(() => {
    disposed = true
    pause()
  })
  provide(queueActions, {
    send: () => void sendQueued(),
    steer,
    available,
    unsaved: () => feed.persisted.unsaved.value,
    conflict: () => !!feed.persisted.conflict.value,
    choose: feed.persisted.choose
  })

  async function loadOptions() {
    const state = snapshot.value
    if (!state) return
    try {
      const result = await api.native.capabilities(state.providerId)
      if ('reason' in result) {
        refused.value = true
        return
      }
      const current = state.phase === 'active' ? state.config : state.lastRun?.config
      const options = nextOptions(
        result.value,
        draft.options ?? (current && { model: current.model, effort: current.effort, profile: 'read-only' })
      )
      if (!options) {
        refused.value = true
        return
      }
      capabilities.value = result.value
      draft.options = options
    } catch {
      refused.value = true
    }
  }
  watch(snapshot, () => void loadOptions(), { once: true })

  function rejected(cause: NativeReason, requested: NonNullable<typeof draft.options>) {
    reason.value = cause
    refused.value = true
    contextProblem.value = draft.references.length ? contextFailure(cause) : undefined
    profileRefused.value =
      !contextProblem.value &&
      requested.profile !== 'read-only' &&
      (cause === 'permission-required' || cause === 'unsupported')
    if (profileRefused.value && draft.options === requested) {
      requested.profile = 'read-only'
      delete requested.shell
    }
  }
  async function sendMessage(
    message: ReturnType<typeof capture>,
    commandId: string,
    after?: NativeDraft['after'],
    review?: Draft['review']
  ) {
    const { text, quote, attachments, options, references } = message
    const pending = review && { review, unchanged: captureContext(draft, attachments) }
    const input: NativeDraft = {
      ...(after ? { after } : {}),
      sessionId,
      commandId,
      prompt: text,
      options: { ...options },
      references: [
        ...references.map((item) => ({ ...item })),
        ...(quote ? [{ kind: 'quote' as const, text: quote }] : [])
      ]
    }
    const contents = await readAttachments(attachments)
    if ('reason' in contents) return { reason: 'invalid' } as const
    if (disposed || disconnected.value || status.value !== 'free') return { reason: 'busy' } as const
    if (queue.sending && !queueReady(message, draft.options, !!after)) return { reason: 'permission-required' } as const
    if (attachments.length) input.attachments = contents.value
    if (!pending) return store.start(input)
    return handoff.send(
      input,
      pending.review,
      () => snapshot.value,
      () => !disposed && !disconnected.value && !feed.persisted.conflict.value && pending.unchanged()
    )
  }
  async function steer() {
    const state = snapshot.value
    if (!available() || state?.phase !== 'active' || state.pending.length || state.control) return false
    if (capabilities.value?.features.steer !== 'confirmed' || !canSteer(draft)) return false
    const text = draft.text
    pause()
    busy.value = true
    try {
      const result = await store.steer({ sessionId, runId: state.runId, text })
      if ('reason' in result) return false
      if (draft.text === text) draft.text = ''
      return true
    } catch {
      return false
    } finally {
      busy.value = false
    }
  }
  async function sendQueued(after?: NativeDraft['after']) {
    const item = queue.items[0]
    if (draft.review || !item || !queueReady(item, draft.options, !!after) || status.value !== 'free' || !available())
      return
    // Erst ein ausdrücklich wiederholter, unbestätigter Start erhält eine neue ID.
    if (queue.failed) item.id = crypto.randomUUID()
    const commandId = item.id
    queue.sending = true
    busy.value = true
    queue.failed = false
    try {
      const result = await sendMessage(item, commandId, after)
      if ('reason' in result) {
        queue.failed = true
        return
      }
      queue.items.shift()
      feed.reset(result.value)
      if (!disposed && item.options.profile === 'read-only' && queue.items[0]?.options.profile === 'read-only')
        queue.waiting = confirmedRun(result.value, commandId, snapshot.value)
    } catch {
      queue.failed = true
      feed.disconnected.value = true
    } finally {
      queue.sending = false
      busy.value = false
    }
  }
  async function submit() {
    if (!canSend.value || !draft.options) return
    busy.value = true
    const options = draft.options
    const message = capture(draft, options)
    try {
      const result = await sendMessage(message, crypto.randomUUID(), undefined, draft.review)
      if ('reason' in result) return rejected(result.reason, options)
      reason.value = undefined
      refused.value = false
      consume(draft, message)
      if (draft.options === options && options.profile === 'workspace') options.profile = 'read-only'
      feed.reset(result.value)
    } catch {
      feed.disconnected.value = true
    } finally {
      busy.value = false
    }
  }
  async function resume() {
    if (busy.value || status.value !== 'ended') return
    busy.value = true
    try {
      const result = await store.resume(sessionId)
      reason.value = 'reason' in result ? result.reason : undefined
      refused.value = 'reason' in result
      if ('value' in result) {
        feed.reset(result.value)
        await loadOptions()
      }
    } catch {
      feed.disconnected.value = true
    } finally {
      busy.value = false
    }
  }
  async function interrupt() {
    const state = snapshot.value
    if (state?.phase !== 'active' || busy.value) return
    pause()
    busy.value = true
    try {
      refused.value = 'reason' in (await store.interrupt(state))
    } catch {
      feed.disconnected.value = true
    } finally {
      busy.value = false
    }
  }
  async function retry() {
    pause()
    reason.value = undefined
    refused.value = false
    await feed.sync()
    await loadOptions()
  }
  return {
    snapshot,
    draft,
    capabilities,
    profileRefused,
    reason,
    contextProblem,
    status,
    rows: feed.rows,
    texts: feed.texts,
    disconnected,
    refused,
    canSend,
    busy,
    submit,
    resume,
    interrupt,
    retry
  }
}
