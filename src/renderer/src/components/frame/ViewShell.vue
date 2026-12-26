<script setup lang="ts">
/**
 * Der Platz um eine gezeigte Ansicht (oberflaechen-architektur/22, A8), nur für `ViewHost.vue`: gibt ihr Platz und
 * Rahmen, setzt den Fokus nach dem Zeigen und nach einem Dialog und fragt sie bei Esc (`useViewEscape`). So kennt keine
 * Ansicht einen Store des Rahmens. Wann der Fokus wandert, entscheidet `frame/view-focus.ts`.
 */
import { computed, nextTick, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import { announce } from '../../composables/use-announcer'
import { useViewEscape } from '../../composables/use-overlay-escape'
import { reportError } from '../../errors/report-error'
import type { FrameApi, ViewExposed, ViewPlace } from '../../frame/view-contract'
import { dialogEnded, focusLost, takesFocusFrom, wantsFocus } from '../../frame/view-focus'
import { stepOf } from '../../frame/view-showing'
import { useOverlaysStore } from '../../stores/overlays'
import { usePluginRegisterStore } from '../../stores/plugin-register'
import { useViewStore } from '../../stores/view'
import ViewDrawing from './ViewDrawing.vue'

const props = defineProps<{
  /** Die Typ-ID, für das Protokoll. */
  type: string
  /** Typ und Angaben der Ansicht; ändern sie sich, zeigt der Platz etwas anderes. */
  viewKey: string | undefined
  /** Der Code der Ansicht ist da, und sie steht im Platz. */
  shown: boolean
  title: string | undefined
  region: ViewPlace['region']
  active: boolean
  /**
   * Nicht zu sehen, gleich warum. Verdecken (`v-show`) setzt `ViewHost.vue`, und nur nach seiner eigenen Angabe: Aus
   * `KeepAlive` zurück ist der Platz so sofort da, ehe die Ansicht misst.
   */
  hidden: boolean
  shell: HTMLElement | undefined
  takesFocus: boolean
  /** Die Ansicht, solange sie steht. */
  view: () => ViewExposed | undefined
}>()
defineSlots<{
  default(given: { place: ViewPlace | undefined; frame: FrameApi }): unknown
}>()

const plugins = usePluginRegisterStore()
const overlays = useOverlaysStore()
const root = useTemplateRef('root')

const place = computed<ViewPlace | undefined>(() => {
  const shell = props.shell ?? root.value
  return shell ? { region: props.region, shell, active: props.active } : undefined
})
const frame: FrameApi = {
  async navigate(target) {
    const owner = plugins.views.get(target.view)?.plugin
    if (!owner || !plugins.running.has(owner)) return false
    const step = stepOf(plugins.views, target)
    return step ? useViewStore().navigate(step) : false
  },
  announce
}

/** Ob der Platz den Fokus gerade nehmen darf: Eine aufgenommene Ansicht bekommt ihn nur von der, die sie aufnimmt. */
const mayFocus = (): boolean => props.takesFocus && props.active && !props.hidden && props.region !== 'nested'

function focusShell(): void {
  if (!root.value) return
  root.value.tabIndex = -1
  root.value.focus({ preventScroll: true })
}

/** Fragt die Ansicht. Wirft sie dabei, gilt das als Nein: Fokus und Esc gehen weiter wie ohne sie. */
function askView(call: keyof ViewExposed): boolean {
  try {
    return props.view()?.[call]?.() === true
  } catch (error) {
    reportError(`Ansicht ${call}: ${props.type}`, error)
    return false
  }
}

/** Bietet ihr den Fokus an. Es zählt auch, wohin sie ihn setzte, wenn sie es nicht sagt: Dort nimmt ihn niemand weg. */
function offerFocus(call: 'focus' | 'refocus'): boolean {
  const before = document.activeElement
  if (askView(call)) return true
  const now = document.activeElement
  return now !== before && !focusLost(now)
}

/**
 * Der offene Wunsch nach dem Zeigen; er wartet, bis der Code der Ansicht da ist und kein Overlay mehr darüber liegt.
 * `from` steht fest, sobald der Schritt gezeichnet und das Overlay zu ist, aus dem er kam: Dieses gibt den Fokus erst
 * seinem Auslöser zurück, und das ist keine Bewegung des Nutzers.
 */
const request = shallowRef<{ from?: Element | null }>()

async function settle(): Promise<void> {
  const current = request.value
  if (!current) return
  await nextTick()
  if (request.value !== current || overlays.covered) return
  const active = document.activeElement
  if (current.from === undefined) current.from = active
  if (!props.shown || !root.value) return
  request.value = undefined
  if (!mayFocus() || !takesFocusFrom({ active, content: root.value, covered: false }, current.from)) return
  if (!offerFocus('focus')) focusShell()
}

function ask(): void {
  request.value = mayFocus() && props.viewKey !== undefined ? {} : undefined
  void settle()
}
onMounted(ask)
watch(() => (props.active && !props.hidden ? props.viewKey : undefined), ask)
watch(() => props.shown, settle)

// Der Dialog gibt den Fokus an seinen Auslöser zurück, und dort bleibt er (A6). Nur eine Ansicht mit `refocus` darf ihn
// sich dort holen. Hat ihn niemand mehr, etwa weil der Auslöser weg ist, bekommt ihn die Ansicht wie nach dem Zeigen.
watch(
  () => overlays.stack,
  async (now, before) => {
    void settle()
    // Ein Menü im Dialog kann mit ihm zugleich schließen: Es zählt, ob ein Dialog dabei war.
    const ended = before.find(({ kind }) => kind !== 'menu')
    if (!dialogEnded(now.at(-1), ended)) return
    await nextTick()
    // Ist der Auslöser weg, sucht die Ansicht vielleicht selbst einen Platz (`useRowDeparture`): Sie ist zuerst dran.
    if (focusLost(document.activeElement)) await nextTick()
    if (!props.shown || !root.value || !mayFocus()) return
    const active = document.activeElement
    if (!wantsFocus({ active, content: root.value, covered: overlays.covered })) return
    if (!offerFocus(focusLost(active) ? 'focus' : 'refocus') && focusLost(document.activeElement)) focusShell()
  }
)

useViewEscape(
  () => props.active && !props.hidden,
  () => askView('escape')
)
</script>

<template>
  <div ref="root" class="view-shell" role="group" :aria-label="title">
    <ViewDrawing><slot :place :frame /></ViewDrawing>
  </div>
</template>

<style scoped>
.view-shell {
  display: grid;
  min-width: 0;
  min-height: 0;
}
</style>
