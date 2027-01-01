/**
 * Die Anfrage, die gerade zu beantworten ist (remote-control/56, 367). Der Agent stellt oft mehrere nacheinander: Die
 * nächste steht am selben Platz, sobald der Rechner die Antwort auf die vorige angenommen hat.
 */
import { computed, ref, watch, type Ref } from 'vue'
import type { RemoteView } from '../../../../shared/remote'
import { useDomEvent } from '../../composables/use-dom-event'
import { requestKeyOf, type useAnswers } from './use-answers'
import { GUARD_MS } from './use-tap-guard'

/** Erscheint die nächste, während wieder das Eingabefeld dasteht, kann noch ein Tipper unterwegs sein, der ihm galt. */
export const SOON_MS = 300

type Answers = Pick<ReturnType<typeof useAnswers>, 'underway' | 'told' | 'quiet'>

/** `view`: der Stand ohne das hier schon Beantwortete. */
export function useAsked(view: Readonly<Ref<RemoteView | undefined>>, { underway, told, quiet }: Answers) {
  const open = computed(() => (view.value?.control ? (view.value.requests ?? []) : []))
  const request = computed(() => underway.value?.request ?? open.value[0])
  const requestKey = computed(() => (request.value ? requestKeyOf(request.value) : ''))
  /** Die erste offene Frage eines Agenten in eigener Ansicht (431). */
  const asked = computed(() => view.value?.questions?.find(({ state }) => state === 'open'))
  let tapped = -Infinity
  const tap = (): void => void (tapped = performance.now())
  useDomEvent('document', 'pointerdown', tap, { capture: true })
  useDomEvent('document', 'click', tap, { capture: true })
  /** Wie lange die Anfrage nach ihrem Erscheinen mindestens nichts annimmt. */
  let least = GUARD_MS
  watch(
    requestKey,
    (now, before) => {
      if (!now) return
      least = before ? 0 : told.value ? SOON_MS : GUARD_MS
    },
    { flush: 'sync' }
  )
  // Endet der Lauf, läuft auch das Erlaubte nicht mehr.
  watch(
    () => view.value?.status,
    (status) => status !== 'running' && status !== 'needs-you' && quiet()
  )
  return {
    request,
    requestKey,
    asked,
    questionKey: computed(() => asked.value?.id ?? ''),
    /** So viele warten hinter ihr. */
    more: computed(() => open.value.filter((one) => requestKeyOf(one) !== requestKey.value).length),
    /** Wie lange sie jetzt noch nichts annimmt: Ein Doppeltipp auf die vorige gilt ihr nicht (`useTapGuard`). */
    guard: (): number => Math.max(least, GUARD_MS - (performance.now() - tapped))
  }
}

/** Welcher Knopf gedrückt ist, bis die Antwort ankam oder scheiterte. */
export function usePressed<T extends string>(locked: () => boolean) {
  const pressed = ref<T>()
  watch(locked, (now) => {
    if (!now) pressed.value = undefined
  })
  return pressed as Ref<T | undefined>
}
