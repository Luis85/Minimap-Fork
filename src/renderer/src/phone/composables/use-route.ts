/**
 * Wo das Handy steht, mit Verlauf: Die Zurück-Geste schließt das Geöffnete, bevor sie die Seite verlässt, und nach dem
 * Neuladen steht dieselbe Ansicht da. Im Verlauf des Browsers liegt nur die Stelle in der Liste, die Liste selbst im
 * `sessionStorage` (`place-store.ts`): So nimmt „Trennen“ beides mit.
 */
import { onScopeDispose, ref, shallowRef } from 'vue'
import { depthOf, home, isOpen, samePlace, type Route } from '../route'
import type { ScrollPlace } from './use-kept-scroll'

interface Trail {
  routes: Route[]
  index: number
}

/** Die Stelle, die der Eintrag des Browsers nennt. */
function indexIn(state: unknown): number {
  const place = state && typeof state === 'object' && 'place' in state ? state.place : 0
  return typeof place === 'number' && Number.isInteger(place) && place >= 0 ? place : 0
}

/** So lange braucht ein Schritt im Verlauf höchstens, und so viele geht es über Sprünge einer eigenen Seite hinweg. */
const STEP_MS = 300
const MOST_JUMPS = 50

/**
 * `moved` folgt auf die Zurück- oder Vor-Geste, mit dem, was vorher offen war. `over` schließt ein Menü oder Blatt über der
 * Ansicht.
 */
export function useRoute(restored: Route[], moved: (before: Route) => void, over: () => (() => void) | undefined) {
  const saved = restored[indexIn(history.state)]
  const trail = shallowRef<Trail>(
    saved ? { routes: restored, index: indexIn(history.state) } : { routes: [home()], index: 0 }
  )
  const route = ref<Route>(trail.value.routes[trail.value.index] ?? home())
  if (!saved) history.replaceState({ place: 0 }, '')
  /** Je Stelle im Verlauf, wo man las. */
  const reading = new Map<number, ScrollPlace>()
  function placeOf(at: number): ScrollPlace {
    const place = reading.get(at) ?? {}
    reading.set(at, place)
    return place
  }
  /** Ab hier geht der Weg neu weiter. */
  function forgetFrom(at: number): void {
    for (const place of reading.keys()) if (place >= at) reading.delete(place)
  }

  /** Läuft, solange der Verlauf seiner Stelle noch hinterhergeht. */
  let stepping: ReturnType<typeof setTimeout> | undefined
  /**
   * Stellt nach dem Schließen sicher, dass der Verlauf an der Stelle `at` steht: Auch die Sprünge innerhalb einer eigenen
   * Seite (`PageDraft`) stehen darin. Ohne die weiteren Schritte zurück öffnete die Zurück-Geste die Seite wieder.
   */
  function settleAt(at: number, jumps: number): void {
    clearTimeout(stepping)
    stepping = undefined
    if (!jumps || trail.value.index !== at) return
    stepping = setTimeout(() => {
      const behind = trail.value.index === at && indexIn(history.state) > at
      if (behind) history.back()
      settleAt(at, behind ? jumps - 1 : 0)
    }, STEP_MS)
  }

  /** Tiefer legt einen Eintrag an, ebenso `over`, was aus etwas anderem heraus aufgeht; ein Wechsel auf gleicher Höhe ersetzt ihn, der Weg zurück geht im Verlauf zurück. */
  function go(next: Route, over = false): void {
    const { routes, index } = trail.value
    const passed = routes.slice(0, index)
    const same = passed.findLastIndex((one) => samePlace(one, next))
    // Ein anderer Reiter liegt gleich über den Chats oder Projekten, auch wenn im vorigen etwas offen war.
    const depth = depthOf(next)
    const besides = !over && depth <= 2 && depthOf(route.value) > depth
    const before = same < 0 && besides ? passed.findLastIndex((one) => depthOf(one) < depth) + 1 : same
    if (before >= 0 && before < index) goBackTo(before, next)
    else goOn(next, over || depth > depthOf(route.value))
    route.value = next
  }
  /** Die Stelle lag schon auf dem Weg: Der Verlauf geht dorthin zurück. */
  function goBackTo(at: number, next: Route): void {
    const { routes, index } = trail.value
    trail.value = { routes: routes.with(at, next), index: at }
    history.go(at - index)
    settleAt(at, route.value.page ? MOST_JUMPS : 0)
  }
  /** Weiter nach vorn, `deeper` mit eigenem Eintrag im Verlauf. */
  function goOn(next: Route, deeper: boolean): void {
    const { routes, index } = trail.value
    const at = deeper ? index + 1 : index
    if (deeper || !samePlace(next, route.value)) forgetFrom(at)
    trail.value = { routes: [...routes.slice(0, at), next], index: at }
    if (deeper) history.pushState({ place: at }, '')
    else history.replaceState({ place: at }, '')
  }
  /** Öffnet `next` gleich über der Liste `under`, wo man auch steht; gelesen wird an `place` weiter. */
  function reopen(under: Route, next: Route, place: ScrollPlace): void {
    const { routes, index } = trail.value
    const at = 2
    forgetFrom(routes[1] && samePlace(routes[1], under) ? at : 1)
    reading.set(at, place)
    trail.value = { routes: [home(), under, next], index: at }
    if (index > at) {
      history.go(at - index)
      settleAt(at, route.value.page ? MOST_JUMPS : 0)
    }
    for (let step = index + 1; step <= at; step++) history.pushState({ place: step }, '')
    route.value = next
  }
  function onPop({ state }: PopStateEvent): void {
    const { routes, index } = trail.value
    const at = Math.min(indexIn(state), routes.length - 1)
    const next = routes[at]
    // Den eigenen Weg zurück hat `go` schon gezeigt.
    if (!next || at === index || (stepping && at > index)) return
    const before = route.value
    // Ein Menü ohne eigene Stelle geht zu, und der Verlauf wieder dorthin, wo die Ansicht noch steht (243).
    const close = at < index && !before.menu && !before.about && !before.picture ? over() : undefined
    if (close) {
      history.go(index - at)
      return close()
    }
    trail.value = { routes, index: at }
    route.value = next
    moved(before)
  }
  /** Von den Chats zurück zu den Projekten; zwischen den übrigen Reitern wechselt nur ihre Leiste. */
  function wayBack(): (() => void) | undefined {
    if (route.value.tab !== 'chats' || isOpen(route.value)) return undefined
    return trail.value.index > 0 ? () => history.back() : () => go(home())
  }
  /** Der Weg nach vorn, solange dort eine Ansicht offen war; zwischen den Reitern wechselt nur ihre Leiste. */
  function wayForward(): (() => void) | undefined {
    const next = trail.value.routes[trail.value.index + 1]
    return next && isOpen(next) ? () => history.forward() : undefined
  }
  /** Vergisst den Weg, etwa wenn das Gerät nicht mehr gekoppelt ist. */
  function reset(): void {
    forgetFrom(0)
    trail.value = { routes: [home()], index: 0 }
    route.value = home()
    history.replaceState({ place: 0 }, '')
  }
  addEventListener('popstate', onPop)
  onScopeDispose(() => {
    clearTimeout(stepping)
    removeEventListener('popstate', onPop)
  })
  return { route, trail, go, reopen, reset, wayBack, wayForward, reading: () => placeOf(trail.value.index) }
}
