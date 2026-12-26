/**
 * Ob ein Platz gerade nicht zu sehen ist (oberflaechen-architektur/22): verdeckt, mit `KeepAlive` weggelegt oder in
 * einer Ansicht, die es selbst gerade nicht ist. Für `ViewHost.vue`; was darin steht, erfährt es von hier.
 */
import {
  computed,
  getCurrentInstance,
  inject,
  onActivated,
  onDeactivated,
  provide,
  shallowRef,
  type ComputedRef,
  type InjectionKey
} from 'vue'

/** Ob die Ansicht, die eine andere aufnimmt, gerade nicht zu sehen ist: Dann ist es die innere auch nicht. */
const outerUnseenKey: InjectionKey<ComputedRef<boolean>> = Symbol('view-unseen')

/** `onDeactivated` meldet nur, was beim Weglegen schon stand: Wer in etwas Weggelegtem erst entsteht, sieht dort nach. */
function startsShelved(): boolean {
  for (let part = getCurrentInstance()?.parent; part; part = part.parent) if (part.isDeactivated) return true
  return false
}

export function useUnseen(hidden: () => boolean): ComputedRef<boolean> {
  const shelved = shallowRef(startsShelved())
  onDeactivated(() => (shelved.value = true))
  onActivated(() => (shelved.value = false))
  const outer = inject(outerUnseenKey, undefined)
  const unseen = computed(() => hidden() || shelved.value || outer?.value === true)
  provide(outerUnseenKey, unseen)
  return unseen
}
