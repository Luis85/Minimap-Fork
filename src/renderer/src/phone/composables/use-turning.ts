/**
 * Ein Zeichen, das sich dreht, solange etwas läuft, und seine Umdrehung danach beendet (remote-control/355): So ist auch
 * ein sehr kurzes Laden zu sehen und flackert nicht. Mit `halted` steht es sofort still.
 */
import { onScopeDispose, readonly, ref, watch, type Ref } from 'vue'

/** Eine Umdrehung von `animate-spin`. */
const TURN_MS = 1000

export function useTurning(runs: () => boolean, halted: () => boolean): Readonly<Ref<boolean>> {
  const turning = ref(false)
  let since = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  function stop(): void {
    clearTimeout(timer)
    timer = undefined
    turning.value = false
  }
  watch(
    [runs, halted],
    ([running, still]) => {
      if (still) return stop()
      if (running) {
        clearTimeout(timer)
        timer = undefined
        if (!turning.value) since = Date.now()
        turning.value = true
      } else if (turning.value) timer ??= setTimeout(stop, TURN_MS - ((Date.now() - since) % TURN_MS))
    },
    { immediate: true, flush: 'sync' }
  )
  onScopeDispose(() => clearTimeout(timer))
  return readonly(turning)
}
