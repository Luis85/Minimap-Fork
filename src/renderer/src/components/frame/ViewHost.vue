<script setup lang="ts">
/**
 * Zeigt eine Ansicht aus dem Register (oberflaechen-architektur/22): nur über Typ-ID und Angaben, geladen erst beim
 * Zeigen. Der einzige Weg, auf dem eine Region oder eine andere Ansicht (`region="nested"`) eine Ansicht zeigt. Was sie
 * über den Vertrag bekommt, dazu Fokus und Esc, steht in `ViewShell.vue`.
 *
 * Fällt die Ansicht aus, bleibt der Platz leer und meldet `failed`; der Rest des Fensters läuft weiter, denn sie zeichnet
 * in einem eigenen Durchgang (`ViewDrawing.vue`). Steht sie schon und nur ein Teil von ihr wirft, bleibt sie samt dem,
 * was der Nutzer darin tat. Grenze: Scheitert in ihr das Einsetzen eines Teils, kann auch ihr Abbau werfen; dann bleibt
 * ihr altes Bild stehen, und der Ausfall trifft die nächste Ansicht (oberflaechen-architektur/24).
 *
 * Bei neuen Angaben bleibt dieselbe Instanz stehen; soll sie neu entstehen, setzt der Aufrufer einen `key`. Eine andere
 * Art ist immer eine neue Instanz, auch mit derselben Komponente. Ob die Erweiterung läuft, prüft der Platz noch nicht
 * (`extension-off`, oberflaechen-architektur/24).
 */
import {
  computed,
  nextTick,
  onErrorCaptured,
  onScopeDispose,
  shallowRef,
  useTemplateRef,
  watch,
  type ComponentPublicInstance
} from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { reportError } from '../../errors/report-error'
import type { ViewExposed, ViewFailure, ViewPart, ViewPlace } from '../../frame/view-contract'
import {
  breaksView,
  isBlank,
  loadedView,
  loadEagerViews,
  loadView,
  VIEW_LOADING_DELAY_MS
} from '../../frame/view-loading'
import { failureKey, readView, sameRead, titleOfView } from '../../frame/view-showing'
import { usePluginRegisterStore } from '../../stores/plugin-register'
import PageLoading from './PageLoading.vue'
import ViewShell from './ViewShell.vue'

const props = withDefaults(
  defineProps<{
    type: string
    params?: unknown
    region: ViewPlace['region']
    /** Der Platz hat die Tastatur: Nur dann bekommt die Ansicht Fokus und Esc. */
    active: boolean
    hidden?: boolean
    /** Die Hülle des Platzes, wenn sie mehr ist als dieses Element, etwa das Feld samt Kopfzeile. */
    shell?: HTMLElement | undefined
    /** `false`: Der Wechsel nimmt den Fokus nicht (ein leiser Wechsel, die rechte Leiste folgt nur). */
    takesFocus?: boolean
  }>(),
  { params: () => ({}), takesFocus: true, shell: undefined }
)
const emit = defineEmits<{
  close: []
  /** Der Ausfall des Platzes, einmal je Art und Angaben; ohne Grund: Er gilt nicht mehr. */
  failed: [reason: ViewFailure | undefined]
}>()

const t = useMessages()
const plugins = usePluginRegisterStore()

const unseen = useUnseen(() => props.hidden)

/** Gleiche Angaben als neues Objekt stoßen die Ansicht nicht an: Es bleibt beim alten Stand. */
const read = computed<ReturnType<typeof readView>>((before) =>
  sameRead(before, readView(plugins.views, props.type, props.params))
)
const shown = computed(() => ('view' in read.value ? read.value : undefined))
const load = computed(() => shown.value?.view.load)

/** Der Ausfall dieser Ansicht mit diesen Angaben, beim Laden oder Zeichnen. */
const broken = shallowRef<ViewFailure>()
const failure = computed(() => ('reason' in read.value ? read.value.reason : broken.value))
/** Ein leerer Platz trägt keinen Namen. */
const title = computed(() =>
  shown.value && !failure.value ? titleOfView(shown.value.view, shown.value.params, t.value) : undefined
)
/** Der zuletzt geladene Code. Er gilt nur, solange der Platz noch diese Ansicht zeigt. */
const ready = shallowRef<{ load: ViewPart['load']; component: object }>()
const component = computed(() =>
  !failure.value && ready.value && ready.value.load === load.value ? ready.value.component : undefined
)

/** Die Ansicht; erst gesetzt, wenn sie steht. */
const view = useTemplateRef<ComponentPublicInstance & ViewExposed>('view')
const shownView = (): ViewExposed | undefined => view.value ?? undefined
/** Der Platz um sie. */
const around = useTemplateRef<ComponentPublicInstance>('around')
let gone = false
onScopeDispose(() => (gone = true))

async function open(wanted: ViewPart['load'], key: string | undefined): Promise<void> {
  try {
    const component = loadedView(wanted) ?? (await loadView(wanted))
    // Zeigt der Platz inzwischen eine andere Ansicht, zählt diese Antwort nicht mehr.
    if (load.value === wanted) ready.value = { load: wanted, component }
  } catch (error) {
    // Auch derselbe Fehlschlag, auf den zwei Versuche warteten, zählt nur einmal.
    if (gone || failure.value || shown.value?.key !== key) return
    reportError(`Ansicht laden: ${props.type}`, error)
    broken.value = 'load-failed'
  }
}

// Ein anderer Typ oder andere Angaben sind ein neuer Versuch.
watch(
  () => shown.value?.key,
  () => (broken.value = undefined)
)
// Code einer abgeschalteten Erweiterung läuft nicht vorab.
watch(() => plugins.views.all.filter(({ plugin }) => plugins.running.has(plugin)), loadEagerViews, { immediate: true })
watch(
  [load, () => shown.value?.key, unseen],
  ([wanted, key, hidden]) => {
    if (wanted && !hidden && !failure.value) void open(wanted, key)
  },
  { immediate: true }
)
watch(
  [failure, () => shown.value?.key ?? failureKey(props.type, props.params)],
  ([reason], [before]) => {
    if ('error' in read.value) reportError(`Angaben prüfen: ${props.type}`, read.value.error)
    if (reason || before) emit('failed', reason)
  },
  { immediate: true }
)
onErrorCaptured((error, _part, info) => {
  if (!breaksView(info)) return undefined
  reportError(`Ansicht zeichnen: ${props.type}`, error)
  if (view.value) void giveUpBlank(shown.value?.key)
  else broken.value = 'render-failed'
  return false
})
/** Ob ihr ganzes Bild fehlt, steht erst nach dem Zeichnen fest, in dem der Fehler kam. */
async function giveUpBlank(key: string | undefined): Promise<void> {
  await nextTick()
  if (!component.value || shown.value?.key !== key || !around.value) return
  if (isBlank((around.value.$el as HTMLElement).childNodes)) broken.value = 'render-failed'
}

/** Der Lader, auf den der Platz gerade wartet, und der, auf den er seit `VIEW_LOADING_DELAY_MS` wartet. */
const waiting = computed(() => (component.value || failure.value || unseen.value ? undefined : load.value))
const slow = shallowRef<ViewPart['load']>()
watch(
  waiting,
  (wanted, _before, onCleanup) => {
    slow.value = undefined
    if (!wanted) return
    const timer = setTimeout(() => (slow.value = wanted), VIEW_LOADING_DELAY_MS)
    onCleanup(() => clearTimeout(timer))
  },
  { immediate: true }
)
</script>

<script lang="ts">
import {
  getCurrentInstance,
  inject,
  onActivated,
  onDeactivated,
  provide,
  type ComputedRef,
  type InjectionKey
} from 'vue'

/** Ob die Ansicht, die eine andere aufnimmt, gerade nicht zu sehen ist: Dann ist es die innere auch nicht. */
const outerUnseen: InjectionKey<ComputedRef<boolean>> = Symbol('view-unseen')

/** `onDeactivated` meldet nur, was beim Weglegen schon stand: Wer in etwas Weggelegtem erst entsteht, sieht dort nach. */
function startsShelved(): boolean {
  for (let part = getCurrentInstance()?.parent; part; part = part.parent) if (part.isDeactivated) return true
  return false
}

/** Nicht zu sehen: verdeckt, mit `KeepAlive` weggelegt oder in einer Ansicht, die es selbst gerade nicht ist. */
function useUnseen(hidden: () => boolean): ComputedRef<boolean> {
  const shelved = shallowRef(startsShelved())
  onDeactivated(() => (shelved.value = true))
  onActivated(() => (shelved.value = false))
  const outer = inject(outerUnseen, undefined)
  const unseen = computed(() => hidden() || shelved.value || outer?.value === true)
  provide(outerUnseen, unseen)
  return unseen
}
</script>

<template>
  <ViewShell
    v-show="!hidden"
    ref="around"
    v-slot="given"
    :type
    :view-key="shown?.key"
    :shown="component !== undefined"
    :title
    :region
    :active
    :hidden="unseen"
    :shell
    :takes-focus
    :view="shownView"
  >
    <component
      :is="component"
      v-if="component"
      :key="type"
      ref="view"
      :params="shown?.params"
      :hidden="unseen"
      :place="given.place"
      :frame="given.frame"
      @close="emit('close')"
    />
    <PageLoading v-else-if="slow" />
  </ViewShell>
</template>
