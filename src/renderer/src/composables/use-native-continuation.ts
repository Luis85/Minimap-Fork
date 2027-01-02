/**
 * Der Dialog „In neuem Chat fortsetzen“ (M15, Ticket 70; D07, D22, D37, D41). Er liest den
 * Grundkontext als Text, den der Nutzer prüft und redigiert, und lässt Ziel und Arbeitsstand wählen.
 * Abbrechen schreibt nichts. „Neuen Entwurf öffnen“ öffnet einen Chat ohne Auftrag und bindet genau
 * den gezeigten Text; mit `recheck` bindet er neu an einen schon geöffneten Chat.
 */
import { computed, onMounted, onScopeDispose, ref, shallowRef, watch } from 'vue'
import type { ProviderTarget } from '../../../shared/sessions/provider-target'
import type { ContinuationMaterial } from '../../../shared/work-contexts/continuations'
import { api } from '../app/api'
import { canOpen, continuationTargets, loadedCount } from '../sessions/continuation'
import { useNativeContinuationStore } from '../stores/native-continuation'
import { useWorkContextSessionsStore } from '../stores/work-context-sessions'
import { useWorkContextsStore } from '../stores/work-contexts'
import { latest } from '../util/latest'

export interface ContinuationProps {
  /** Der Quellchat mit Anbieter und Ort. */
  source: string
  providerId: string
  cwd?: string | undefined
  /** Neu prüfen für einen schon geöffneten Chat. */
  recheck?: { session: string; contextId: string } | undefined
}
type Failure = 'unavailable' | 'open' | 'bind' | 'changed' | 'unverified'

export function useNativeContinuation(props: ContinuationProps, close: () => void) {
  const store = useNativeContinuationStore()
  const list = useWorkContextsStore()
  const sessions = useWorkContextSessionsStore()
  const targets = shallowRef<ProviderTarget[]>([])
  const target = ref(props.providerId)
  const contextId = ref('')
  const material = shallowRef<(ContinuationMaterial & { contextId: string }) | undefined>()
  const empty = ref(false)
  const removed = ref(false)
  const nextRead = latest()
  /** Die Vorgabe gehört zum Stand. Eigene Eingaben bleiben bis zum ausdrücklichen Neuladen. */
  const initial = ref('')
  const edited = ref<string>()
  const text = computed({
    get: () => edited.value ?? initial.value,
    set(value: string) {
      edited.value = value
    }
  })
  const loaded = ref(0)
  const busy = ref(false)
  const failure = ref<Failure>()
  /** Nach gescheiterter Bindung bleibt der eben geöffnete Chat das Ziel; kein zweiter wird geöffnet. */
  const opened = ref(props.recheck?.session)
  const options = computed(() => list.contexts.filter((item) => (item.state ?? 'active') === 'active'))
  const ready = computed(
    () =>
      !removed.value &&
      (!opened.value || !!contextId.value) &&
      canOpen({
        target: target.value,
        contextId: contextId.value,
        text: text.value,
        material: material.value,
        busy: busy.value
      })
  )

  /** Nur die gewählte Fassung übernehmen. Eine Eingabe während des Lesens geht dem Grundtext vor. */
  async function read(id: string, mode: 'select' | 'reload' | 'keep' = 'keep') {
    if (removed.value) return undefined
    const current = nextRead()
    const before = edited.value
    const found = await store.material(id)
    if (!current() || contextId.value !== id) return undefined
    material.value = found && { ...found, contextId: id }
    empty.value = !found
    if (mode !== 'keep') initial.value = found?.text ?? ''
    if (mode === 'reload' && found && before === edited.value) edited.value = undefined
    return found
  }
  function reload() {
    if (contextId.value) void read(contextId.value, 'reload')
  }
  /** Noch vor dem Lesen eines anderen Stands darf kein Zeichen mehr an die alte Vorgabe angehängt werden. */
  function clearMaterial() {
    nextRead()
    material.value = undefined
    initial.value = ''
    empty.value = false
  }
  watch(
    contextId,
    (id) => {
      clearMaterial()
      removed.value = false
      if (id) void read(id, 'select')
    },
    { flush: 'sync' }
  )
  // Ohne Arbeitsstand darf es erst nach ausdrücklicher Wahl weitergehen. Eigene Eingaben bleiben.
  onScopeDispose(
    store.onForget((id) => {
      if (contextId.value !== id && props.recheck?.contextId !== id) return
      clearMaterial()
      removed.value = true
    })
  )

  onMounted(async () => {
    try {
      if (!list.loaded) await list.load().catch(() => undefined)
      const own = sessions.composer(props.source)
      const linked = own.kind === 'link' ? own.link.contextId : undefined
      const preset = props.recheck?.contextId ?? linked
      contextId.value = options.value.some((item) => item.id === preset) ? (preset ?? '') : ''
      const [available, sources] = await Promise.all([
        api.providers.targets(),
        api.workContextSources.list({ session: props.source }).catch(() => undefined)
      ])
      targets.value = continuationTargets(available, props.providerId)
      if (!targets.value.some((item) => item.instanceId === target.value))
        target.value = targets.value[0]?.instanceId ?? ''
      loaded.value =
        sources && 'value' in sources
          ? loadedCount(sources.value.uses.filter((use) => use.session === props.source))
          : 0
    } catch {
      failure.value = 'unavailable'
    }
  })

  type Bound = { id: string; basis: ContinuationMaterial['basis'] }
  type Attempt = 'done' | 'open' | 'bind' | 'unverified'

  /** Bindet neu an den schon geöffneten Chat; danach zeigt er ihn, falls er beim Öffnen entstand. */
  async function rebind(session: string, context: Bound): Promise<Attempt> {
    const valid = list.stillPresent(context.id)
    // „Neu prüfen“ lässt das Schreibziel eines bestehenden Chats unverändert.
    if (!props.recheck && !(await store.attachTarget(session, context.id))?.()) return 'bind'
    const saved = await store.recheck(session, props.source, text.value, context)
    if (saved !== true) return saved === false ? 'bind' : saved
    // Nach der bestätigten Bindung bleibt die Übergabe auch bei einem späteren Wechsel des Schreibziels.
    // Eine Löschung während der Übersicht macht sie dagegen ungültig.
    if (!props.recheck) await store.show(session, valid)
    return valid() ? 'done' : 'bind'
  }
  /** Öffnet einen neuen Chat; scheitert nur die Bindung, bleibt er das Ziel der Wiederholung. */
  async function openNew(context: Bound | undefined): Promise<Attempt> {
    const request = { source: props.source, instance: target.value, cwd: props.cwd ?? '', text: text.value, context }
    const result = await store.open(request)
    if (!('failure' in result)) return 'done'
    if (result.failure === 'open') return 'open'
    opened.value = result.session
    return result.failure
  }
  /** Hat sich der Grundkontext seither geändert, steht die neue Grundlage bereit; der Text bleibt. */
  async function bindFailure(before: string | undefined, context: Bound | undefined): Promise<Failure> {
    const now = context && (await read(context.id))
    return now && now.basis.digest !== before ? 'changed' : 'bind'
  }

  async function submit() {
    if (!ready.value) return
    busy.value = true
    failure.value = undefined
    const found = material.value
    const context = found && contextId.value ? { id: contextId.value, basis: found.basis } : undefined
    try {
      // Eine Wiederholung gilt dem bereits geöffneten Chat, auch wenn die Liste inzwischen leer ist.
      let attempt: Attempt
      if (!opened.value) attempt = await openNew(context)
      else if (context) attempt = await rebind(opened.value, context)
      else return
      if (attempt === 'done' && !removed.value) return close()
      if (attempt === 'open' || attempt === 'unverified') failure.value = attempt
      else failure.value = await bindFailure(found?.basis.digest, context)
    } catch {
      failure.value = 'unavailable'
    } finally {
      busy.value = false
    }
  }
  return {
    targets,
    target,
    options,
    contextId,
    material,
    empty,
    removed,
    text,
    loaded,
    busy,
    failure,
    ready,
    opened,
    reload,
    submit
  }
}
