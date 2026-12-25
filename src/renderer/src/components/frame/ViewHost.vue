<script setup lang="ts">
/**
 * Zeigt eine Ansicht aus dem Register (oberflaechen-architektur/22): nur über Typ-ID und Angaben, geladen erst beim
 * Zeigen. Der einzige Weg, auf dem eine Region oder eine andere Ansicht (`region="nested"`) eine Ansicht zeigt. Was sie
 * über den Vertrag bekommt, dazu Fokus und Esc, steht in `ViewShell.vue`.
 *
 * Fällt die Ansicht aus, bleibt der Platz leer und meldet `failed`; der Rest des Fensters läuft weiter. Bei neuen
 * Angaben bleibt dieselbe Instanz stehen; soll sie neu entstehen, setzt der Aufrufer einen `key`.
 */
import { computed, onErrorCaptured, shallowRef, watch } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { reportError } from '../../errors/report-error'
import type { ViewFailure, ViewPart, ViewPlace } from '../../frame/view-contract'
import { breaksView, loadedView, loadEagerViews, loadView, VIEW_LOADING_DELAY_MS } from '../../frame/view-loading'
import { readView, titleOfView } from '../../frame/view-showing'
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
const emit = defineEmits<{ close: []; failed: [reason: ViewFailure] }>()

const t = useMessages()
const plugins = usePluginRegisterStore()

const read = computed(() => readView(plugins.views, props.type, props.params))
const shown = computed(() => ('view' in read.value ? read.value : undefined))
const load = computed(() => shown.value?.view.load)
const title = computed(() => shown.value && titleOfView(shown.value.view, shown.value.params, t.value))

/** Der Ausfall dieser Ansicht mit diesen Angaben. */
const broken = shallowRef<ViewFailure>()
const failure = computed(() => ('reason' in read.value ? read.value.reason : broken.value))
/** Der zuletzt geladene Code. Er gilt nur, solange der Platz noch diese Ansicht zeigt. */
const ready = shallowRef<{ load: ViewPart['load']; component: object }>()
const component = computed(() =>
  !failure.value && ready.value && ready.value.load === load.value ? ready.value.component : undefined
)

async function open(wanted: ViewPart['load'], key: string | undefined): Promise<void> {
  try {
    const component = loadedView(wanted) ?? (await loadView(wanted))
    // Zeigt der Platz inzwischen eine andere Ansicht, zählt diese Antwort nicht mehr.
    if (load.value === wanted) ready.value = { load: wanted, component }
  } catch (error) {
    if (shown.value?.key !== key) return
    reportError(`Ansicht laden: ${props.type}`, error)
    broken.value = 'load-failed'
  }
}

// Ein anderer Typ oder andere Angaben sind ein neuer Versuch.
watch(
  () => shown.value?.key,
  () => (broken.value = undefined)
)
watch(() => plugins.views.all, loadEagerViews, { immediate: true })
watch(
  [load, () => shown.value?.key, () => props.hidden],
  ([wanted, key, hidden]) => {
    if (wanted && !hidden && !broken.value) void open(wanted, key)
  },
  { immediate: true }
)
watch(
  read,
  (now) => {
    if ('error' in now) reportError(`Angaben prüfen: ${props.type}`, now.error)
  },
  { immediate: true }
)
watch(
  failure,
  (reason) => {
    if (reason) emit('failed', reason)
  },
  { immediate: true }
)
onErrorCaptured((error, _instance, info) => {
  if (!breaksView(info)) return undefined
  reportError(`Ansicht zeichnen: ${props.type}`, error)
  broken.value = 'render-failed'
  return false
})

/** Der Lader, auf den der Platz gerade wartet, und der, auf den er seit `VIEW_LOADING_DELAY_MS` wartet. */
const waiting = computed(() => (component.value || failure.value || props.hidden ? undefined : load.value))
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

<template>
  <ViewShell
    v-slot="given"
    :view-key="shown?.key"
    :shown="component !== undefined"
    :title
    :region
    :active
    :hidden
    :shell
    :takes-focus
  >
    <component
      :is="component"
      v-if="component"
      :ref="given.hold"
      :params="shown?.params"
      :hidden
      :place="given.place"
      :frame="given.frame"
      @close="emit('close')"
    />
    <PageLoading v-else-if="slow" />
  </ViewShell>
</template>
