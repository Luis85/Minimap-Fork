/**
 * Was ein Agent mit der Stufe Steuern in diesem Fenster zeigen will (agenten-zugriff/10, E5). Hat der Nutzer die Hände
 * frei, wechselt die Ansicht, auf seinen eigenen Wegen und mit einem Schritt im Verlauf. Sonst steht ein leiser
 * Vorschlag mit „Öffnen“ da: höchstens einer, der neueste ersetzt den vorigen. Er geht mit „Öffnen“, „Verwerfen“, wenn
 * er überholt ist und wenn der Aufrufer nicht mehr steuern darf.
 *
 * Ein Vorschlag statt des Wechsels steht auch da, wenn der Wechsel mehr täte als zeigen: eine Session anhängen, in ein
 * anderes Fenster gehen, nach Ungespeichertem fragen. Nichts hier führt zu „Zugriff erteilen“ oder „Vorab erteilt“.
 */
import { defineStore } from 'pinia'
import { computed, effectScope, shallowRef, watch } from 'vue'
import type { OpeningAction, SteerAction, SteerAnswer, SteerCaller } from '../../../shared/agent-api/steering'
import { holderKey } from '../../../shared/agent-api/caller'
import { api } from '../app/api'
import { followOnce } from '../composables/use-followers'
import { useDomEvent } from '../composables/use-dom-event'
import { useSteeredViews } from '../composables/use-steered-views'
import { reportError } from '../errors/report-error'
import type { View } from '../frame/view-history'
import { takesTyping } from '../util/typing-target'
import { useAgentAccessStore } from './agent-access'
import { useAgentMarksStore } from './agent-marks'
import { useDialogsStore } from './dialogs'
import { useDragStore } from './drag'
import { useLeaveGuardsStore } from './leave-guards'
import { useOverlaysStore } from './overlays'
import { useViewStore } from './view'

interface Suggestion {
  action: OpeningAction
  caller: SteerCaller
  /** Die Ansicht, als er kam: „Zurück“ gilt nur von dort. */
  from: View
}

/** So lange nimmt nach einem Wechsel ohne den Nutzer kein Feld die Tastatur: Sein nächster Anschlag ginge sonst hinein. */
const KEYS_HELD_MS = 500

/** Ein Rahmen (Gast, Vorschau) nimmt Tasten, ohne dass die Seite es sieht. */
const holdsKeys = (element: Element | null): boolean => takesTyping(element) || element?.tagName === 'IFRAME'

export const useAgentSteeringStore = defineStore('agent-steering', () => {
  const view = useViewStore()
  const views = useSteeredViews()
  const marks = useAgentMarksStore()
  const access = useAgentAccessStore()
  const overlays = useOverlaysStore()
  const dialogs = useDialogsStore()
  const drag = useDragStore()
  const guards = useLeaveGuardsStore()

  const suggestion = shallowRef<Suggestion>()
  /** Bis wann ein Klick noch dem Vorschlag gelten kann, der eben an dieser Stelle stand. */
  let shownUntil = -Infinity
  watch(suggestion, (_now, before) => before && (shownUntil = performance.now()), { flush: 'sync' })
  /** Steht oder stand eben ein Vorschlag (`ms`)? Eine Karte, die jetzt an seine Stelle rückt, nimmt keinen Klick an. */
  const suggestedWithin = (ms: number): boolean => !!suggestion.value || performance.now() - shownUntil < ms

  const target = computed(() => (suggestion.value ? views.label(suggestion.value.action) : ''))

  function dismiss(): void {
    suggestion.value = undefined
  }

  /** Überholt: Das Ziel ist schon zu sehen oder weg, oder „Zurück“ meinte eine andere Ansicht. */
  const stale = computed(() => {
    const now = suggestion.value
    if (!now) return false
    if (now.action.kind === 'back' && view.view !== now.from) return true
    return views.shown(now.action) || !views.exists(now.action)
  })
  watch(stale, (is) => is && dismiss(), { flush: 'sync' })
  const steers = computed(() => {
    const now = suggestion.value
    if (!now) return false
    const key = holderKey(now.caller.holder)
    return access.access.grants.some(({ holder, level }) => level === 'control' && holderKey(holder) === key)
  })
  watch(steers, (is, was) => was && !is && dismiss(), { flush: 'sync' })

  /** Arbeitet der Nutzer gerade in diesem Fenster, oder würde ein Wechsel ihn etwas fragen (E5)? */
  function busy(focused: boolean): boolean {
    // Hat das Fenster den Fokus, die Seite aber nicht, hat ihn ein Gast des Studios.
    if (focused && (holdsKeys(document.activeElement) || !document.hasFocus())) return true
    if (overlays.covered || dialogs.question || drag.dragging || drag.pickerOpen) return true
    if (view.view.kind === 'starting' || guards.pageGuarded()) return true
    return guards.hasUnsaved(view.panes.map(({ id }) => id))
  }

  /** Das geöffnete Terminal oder ein Eingabefeld bekäme sonst die Tastatur, ohne dass der Nutzer hingesehen hat. */
  function holdKeys(): void {
    const before = document.activeElement
    const release = (element: Element | null): void => {
      if (element !== before && holdsKeys(element)) (element as HTMLElement).blur()
    }
    const scope = effectScope(true)
    const end = (): void => scope.stop()
    scope.run(() => {
      useDomEvent('document', 'focusin', ({ target: entered }) => release(entered as Element | null))
      useDomEvent('document', 'pointerdown', end, { capture: true })
    })
    setTimeout(() => {
      // Ohne Fokus des Fensters kommt kein `focusin`.
      if (scope.active) release(document.activeElement)
      end()
    }, KEYS_HELD_MS)
  }

  async function open(action: OpeningAction, caller: SteerCaller, focused: boolean): Promise<SteerAnswer> {
    if (!views.exists(action)) return views.missing(action)
    if (views.shown(action)) return 'shown'
    if (busy(focused) || views.needsUser(action)) {
      suggestion.value = { action, caller, from: view.view }
      return 'suggested'
    }
    // Ein älterer Vorschlag ist mit dem Wechsel überholt: Es gilt immer das Neueste.
    dismiss()
    holdKeys()
    return views.open(action, false)
  }

  async function highlight(place: Extract<SteerAction, { kind: 'highlight' }>): Promise<SteerAnswer> {
    const { kind: _kind, ...marked } = place
    const { ticket, session } = marked
    if (ticket !== undefined && !views.exists({ kind: 'ticket', ticket })) return 'not-found'
    if (session !== undefined && !views.exists({ kind: 'session', session })) return 'not-found'
    if (overlays.covered || dialogs.question) return 'not-visible'
    return (await marks.mark(marked)) ? 'shown' : 'not-visible'
  }

  /** „Öffnen“: derselbe Weg, als hätte der Nutzer das Ziel selbst gewählt. */
  async function accept(): Promise<void> {
    const now = suggestion.value
    if (!now) return
    dismiss()
    await views.open(now.action, true)
  }

  const follow = followOnce(() => [
    api.view.onSteer(({ requestId, action, caller, focused }) => {
      const done = action.kind === 'highlight' ? highlight(action) : open(action, caller, focused)
      done
        .then((answer) => api.view.steered({ requestId, answer }))
        // Ohne Antwort meldet der Hauptprozess dem Aufrufer nach seiner Frist `operation-failed`.
        .catch((error: unknown) => reportError('Ansicht für einen Agenten zeigen', error))
    })
  ])

  return { suggestion, target, suggestedWithin, accept, dismiss, follow }
})
