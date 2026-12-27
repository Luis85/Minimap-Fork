import { inject, nextTick, onBeforeUnmount, provide, ref, watch, type InjectionKey, type Ref } from 'vue'
import type { PrAction, PrChangeDamage, PrReason } from '../../../shared/pull-requests'
import { usePullRequestsStore } from '../stores/pull-requests'

/** Wo ein Grund gerade steht: Jedes `PrProblem` meldet seine Zeile an und beim Verschwinden wieder ab. */
interface ProblemPlace {
  damage: Readonly<Ref<PrChangeDamage | undefined>>
  shown(line: HTMLElement): void
  gone(): void
}
const PLACE: InjectionKey<ProblemPlace> = Symbol('pr-problem')

/** Für `PrProblem`: Die Zeile gehört zum nächsten `usePrChange` darüber. */
export function useProblemLine(line: Readonly<Ref<HTMLElement | null>>) {
  const place = inject(PLACE, undefined)
  watch(line, (now) => now && place?.shown(now), { flush: 'sync' })
  onBeforeUnmount(() => line.value && place?.gone())
  return place?.damage
}

/**
 * Eine Änderung an einem Pull Request, deren Ablehnung dort steht, wo der Nutzer gehandelt hat, nicht im Kopf der Seite
 * (native-pull-requests/29). `problem` zeigt `PrProblem`; der Fokus kehrt zurück, wenn der gesperrte Knopf ihn verlor.
 * Gibt es die Stelle nicht mehr (anderer Reiter, geschlossenes Formular), steht der Grund im Kopf der Seite (REL-147).
 */
export function usePrChange() {
  const store = usePullRequestsStore()
  const problem = ref<PrReason>()
  const damage = ref<PrChangeDamage>()
  let line: HTMLElement | undefined
  function toHead(): void {
    // Der letzte Grund zählt: Ein gescheiterter Abgleich, der dort schon steht, verdeckt ihn nicht.
    if (damage.value) {
      store.problem = undefined
      store.changeDamage = damage.value
    } else if (problem.value) store.problem = problem.value
    damage.value = undefined
    problem.value = undefined
  }
  const opened = store.id
  provide(PLACE, {
    damage,
    shown: (now) => (line = now),
    gone() {
      line = undefined
      // Beim Wechsel zu einem anderen Pull Request ist der Grund gelesen und gehört nicht zu dem.
      if (store.id === opened) toHead()
    }
  })
  watch(
    () => store.saving || store.loading,
    (busy) => {
      if (!busy) return
      problem.value = undefined
      damage.value = undefined
      line = undefined
    },
    { flush: 'sync' }
  )
  watch(
    () => store.selection,
    () => {
      problem.value = undefined
      damage.value = undefined
    },
    { flush: 'sync' }
  )
  /** `from`: wo der Nutzer gehandelt hat, wenn davor schon auf etwas zu warten war. */
  async function change(action: PrAction, from = document.activeElement) {
    const selected = store.selection
    const done = await store.change(action, problem, damage)
    if (done) return true
    if (selected !== store.selection && !problem.value) return false
    // Ohne Grund lief schon etwas anderes.
    problem.value ??= 'busy'
    await nextTick()
    const lost = !document.activeElement || document.activeElement === document.body
    if (lost && from instanceof HTMLElement) from.focus({ preventScroll: true })
    // Auch in einem zugeklappten Abschnitt sieht ihn niemand.
    if (!line || line.closest('details:not([open])')) toHead()
    // Wer schon woanders tippt, behält seine Ansicht.
    else if (lost || document.activeElement === from) line.scrollIntoView({ block: 'nearest' })
    return false
  }
  return { problem, change }
}
