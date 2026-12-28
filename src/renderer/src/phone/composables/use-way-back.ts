/**
 * Wohin „Zurück“ gerade führt (remote-control/201): Der Kopf der offenen Ansicht nennt es, die Geste nimmt denselben
 * Weg wie sein Knopf. Ohne offene Ansicht gibt es keinen. Was nur über der Ansicht liegt, ohne eigene Stelle im Verlauf,
 * schließt auch das „Zurück“ des Browsers zuerst (243, `use-route.ts`).
 */
import { inject, onBeforeUnmount, onMounted, provide, type InjectionKey } from 'vue'

type Way = () => void
interface Ways {
  all: Set<Way>
  /** Darunter die von Menüs und Blättern über der Ansicht. */
  over: Set<Way>
}
const wayKey: InjectionKey<Ways> = Symbol('wayBack')

/** Für `PhoneApp.vue`: der Weg dessen, was zuletzt aufging, und der des obersten Menüs oder Blatts. */
export function provideWayBack(): Record<'back' | 'over', () => Way | undefined> {
  const ways: Ways = { all: new Set(), over: new Set() }
  provide(wayKey, ways)
  return { back: () => [...ways.all].at(-1), over: () => [...ways.over].at(-1) }
}

/** Für einen Kopf mit dem Knopf „Zurück“; `over`: für ein Menü oder Blatt über der Ansicht. */
export function offerWayBack(way: Way, over = false): void {
  const ways = inject(wayKey, undefined)
  onMounted(() => {
    ways?.all.add(way)
    if (over) ways?.over.add(way)
  })
  onBeforeUnmount(() => {
    ways?.all.delete(way)
    ways?.over.delete(way)
  })
}
