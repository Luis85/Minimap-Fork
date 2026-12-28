/**
 * Eine Zeile mit dem Finger an eine andere Stelle ziehen (remote-control/210): am Griff sofort, sonst nach langem Druck
 * (224), damit Rollen und Antippen bleiben, was sie sind. Solange der Finger liegt, bewegen sich die Zeilen nur zum Schein; erst beim
 * Loslassen ändert sich die Liste. Für flache Listen und für Bäume (318); wohin eine Zeile fällt, rechnet `row-drag.ts`.
 */
import { computed, onScopeDispose, shallowRef, type Ref } from 'vue'
import { useDomEvent } from '../../composables/use-dom-event'
import { rowDrag, type Landing, type RowDrag, type RowSpot } from '../row-drag'

/** So nah am Rand der Liste rollt sie mit, und so schnell höchstens, in px je Bild. */
const RIM = 56
const FASTEST = 12
/** So lange muss der Finger liegen, und so weit darf er dabei zittern. */
const PRESS_MS = 450
const STILL = 8
/** So weit rückt die Zeile ein, während sie sich unterordnet, in px. */
export const NESTED = 22

interface Drag {
  from: number
  landing: Landing
  /** So weit liegt die Zeile von ihrer Stelle entfernt. */
  dy: number
}
/** Ein Finger, der noch liegt. */
interface Press {
  pointer: number
  x: number
  y: number
  timer: ReturnType<typeof setTimeout>
}
interface Hold {
  pointer: number
  rows: RowDrag
  /** Wo Liste und Zeile beim Anheben standen. */
  list: number
  top: number
  height: number
  y: number
  now: { x: number; y: number }
  scroller: HTMLElement | null
  scrolled: number
  frame: number
}

function scrollerOf(element: HTMLElement): HTMLElement | null {
  let above = element.parentElement
  while (above && !/auto|scroll/.test(getComputedStyle(above).overflowY)) above = above.parentElement
  return above
}

/** Zum Rand hin schneller; in der Mitte steht die Liste. */
function pace(y: number, { top, bottom }: DOMRect): number {
  const over = y < top + RIM ? y - top - RIM : Math.max(0, y - bottom + RIM)
  return Math.max(-1, Math.min(1, over / RIM)) * FASTEST
}

export function useRowDrag(
  list: Readonly<Ref<HTMLElement | null>>,
  /** `held`: Eine Zeile hängt am Finger, bis `false` kommt. */
  {
    held,
    drop,
    ready = () => true,
    depths,
    slots
  }: {
    held: (on: boolean) => void
    /** `landing.spot` steht fest: Wo nichts anders würde, kommt es nicht dazu. */
    drop: (from: number, landing: Landing & { spot: RowSpot }) => void
    /** Die Ebene jeder Zeile: Die Liste ist ein Baum, und Zeilen lassen sich unterordnen. */
    depths?: () => readonly number[]
    /** Der Platz jeder Zeile (`row-drag.ts`): Sie bleibt neben ihresgleichen, und ohne lässt sie sich nicht anheben. */
    slots?: (() => readonly (string | undefined)[]) | undefined
    /** Nach langem Druck: ob sich gerade ziehen lässt. */
    ready?: () => boolean
  }
) {
  const drag = shallowRef<Drag>()
  let hold: Hold | undefined
  let pressed: Press | undefined
  /** Ein langer Druck war kein Tipp: Der Klick danach öffnet nichts. */
  let spent = false

  function place(): void {
    const now = drag.value
    const box = list.value?.getBoundingClientRect()
    if (!hold || !now || !box) return
    const { x, y } = hold.now
    // Neben einer flachen Liste bleibt die Zeile, wo sie war; unter einem Baum ist Platz für „ganz ans Ende“.
    const inside = depths || (x >= 0 && x <= window.innerWidth && y >= box.top - RIM && y <= box.bottom + RIM)
    const dy = y - hold.y + (hold.scroller?.scrollTop ?? 0) - hold.scrolled
    const landing = hold.rows.landing(hold.top + (inside ? dy : 0), performance.now())
    const same = dy === now.dy && landing.gap === now.landing.gap && landing.spot?.how === now.landing.spot?.how
    if (!same || landing.under !== now.landing.under) drag.value = { from: now.from, dy, landing }
  }
  function roll(): void {
    if (!hold) return
    const { scroller, now } = hold
    if (scroller) {
      const before = scroller.scrollTop
      scroller.scrollTop += pace(now.y, scroller.getBoundingClientRect())
      if (scroller.scrollTop !== before) place()
    }
    // Unterordnen beginnt mit einer Pause: Dann bewegt sich nichts, was sonst nachsehen ließe.
    if (depths) place()
    hold.frame = requestAnimationFrame(roll)
  }
  function end(): Drag | undefined {
    const done = drag.value
    if (hold) cancelAnimationFrame(hold.frame)
    hold = undefined
    drag.value = undefined
    return done
  }
  function release(): void {
    clearTimeout(pressed?.timer)
    pressed = undefined
  }
  function cancel(): void {
    release()
    if (end()) held(false)
  }
  function start(event: PointerEvent, from: number): void {
    if (!event.isPrimary || event.button !== 0) return
    event.preventDefault()
    cancel()
    lift(event, from)
  }
  /** Die Maus zieht am Griff; ein langer Druck ist nur mit dem Finger üblich, und nur auf der Zeile selbst: Knöpfe daneben haben ihren eigenen. */
  function press(event: PointerEvent, from: number): void {
    const { pointerId: pointer, clientX: x, clientY: y, isPrimary, pointerType } = event
    cancel()
    spent = false
    if (!isPrimary || pointerType === 'mouse' || (slots && slots()[from] === undefined)) return
    if (!(event.target instanceof Element && event.target.closest('[data-slot="row"]'))) return
    const timer = setTimeout(() => {
      pressed = undefined
      spent = true
      if (ready()) lift({ pointerId: pointer, clientX: x, clientY: y }, from)
    }, PRESS_MS)
    pressed = { pointer, x, y, timer }
  }
  function lift(event: Pick<PointerEvent, 'pointerId' | 'clientX' | 'clientY'>, from: number): void {
    if (!list.value) return
    const levels = depths?.()
    const own = slots?.()
    const places = [...list.value.children].map((row, at) => {
      const { top, height } = row.getBoundingClientRect()
      return { top, height, depth: levels?.[at] ?? 0, slot: own?.[at] }
    })
    const lifted = places[from]
    if (!lifted) return
    const { pointerId: pointer, clientX: x, clientY: y } = event
    const scroller = scrollerOf(list.value)
    const rows = rowDrag(places, from, !!depths && !slots)
    const { top } = list.value.getBoundingClientRect()
    const scrolled = scroller?.scrollTop ?? 0
    hold = {
      pointer,
      rows,
      list: top,
      top: lifted.top,
      height: lifted.height,
      y,
      now: { x, y },
      scroller,
      scrolled,
      frame: 0
    }
    drag.value = { from, dy: 0, landing: rows.landing(lifted.top, performance.now()) }
    held(true)
    hold.frame = requestAnimationFrame(roll)
  }

  function follow({ pointerId, clientX: x, clientY: y }: PointerEvent): boolean {
    if (hold?.pointer !== pointerId) return false
    hold.now = { x, y }
    place()
    return true
  }
  useDomEvent('document', 'pointermove', (event) => {
    if (pressed && Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) > STILL) release()
    follow(event)
  })
  // Von Anfang an dabei: Einen erst beim Ziehen angemeldeten Zuhörer fragt iOS nicht mehr, bevor es rollt.
  useDomEvent('document', 'touchmove', (event) => hold && event.cancelable && event.preventDefault(), {
    passive: false
  })
  useDomEvent('document', 'pointerup', (event) => {
    release()
    if (!follow(event)) return
    const done = end()
    // Erst umstellen, dann den neuen Stand zeigen: Sonst spränge die Zeile kurz zurück.
    if (done?.landing.spot) drop(done.from, { ...done.landing, spot: done.landing.spot })
    held(false)
  })
  useDomEvent('document', 'pointercancel', cancel)
  // Ein zweiter Finger bricht ab.
  useDomEvent('document', 'pointerdown', ({ pointerId }) => {
    const { pointer } = hold ?? pressed ?? {}
    if (pointer !== undefined && pointer !== pointerId) cancel()
  })
  useDomEvent('document', 'visibilitychange', cancel)
  onScopeDispose(cancel)

  return {
    drag,
    start,
    press,
    /** Verschluckt den Klick, mit dem ein langer Druck endet. */
    swallow(event: Event): void {
      if (!spent) return
      spent = false
      event.preventDefault()
      event.stopPropagation()
    },
    /** Unter einem liegenden Finger öffnet sich kein Menü des Handys. */
    quiet(event: Event): void {
      if (pressed ?? hold ?? spent) event.preventDefault()
    },
    /** Wo die Zeile `at` gerade zum Schein steht. */
    shiftOf(at: number): string | undefined {
      const now = drag.value
      if (!now || !hold) return undefined
      if (at === now.from && now.landing.spot?.how === 'into') return `translate(${NESTED}px, ${now.dy}px)`
      const y = at === now.from ? now.dy : hold.rows.shift(at, now.landing)
      return y ? `translateY(${y}px)` : undefined
    },
    /** Ob die Zeile `at` mit der gezogenen mitgeht; sie ist solange nicht zu sehen. */
    carried: (at: number): boolean => !!drag.value && !!hold?.rows.carried(at),
    /** Die eine Lücke, in die sie fiele, von der Oberkante der Liste aus. */
    gap: computed(() =>
      drag.value && hold
        ? {
            top: hold.rows.gapTop(drag.value.landing) - hold.list,
            height: hold.height,
            depth: drag.value.landing.depth
          }
        : undefined
    )
  }
}
