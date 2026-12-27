/**
 * Wohin „Zurück“ gerade führt (remote-control/201): Der Kopf der offenen Ansicht nennt es, die Geste nimmt denselben
 * Weg wie sein Knopf. Ohne offene Ansicht gibt es keinen.
 */
import { inject, onBeforeUnmount, onMounted, provide, type InjectionKey } from 'vue'

type Way = () => void
const wayKey: InjectionKey<Set<Way>> = Symbol('wayBack')

/** Für `PhoneApp.vue`; die Rückgabe nennt den Weg der Ansicht, die zuletzt aufging. */
export function provideWayBack(): () => Way | undefined {
  const ways = new Set<Way>()
  provide(wayKey, ways)
  return () => [...ways].at(-1)
}

/** Für einen Kopf mit dem Knopf „Zurück“. */
export function offerWayBack(way: Way): void {
  const ways = inject(wayKey, undefined)
  onMounted(() => ways?.add(way))
  onBeforeUnmount(() => ways?.delete(way))
}
