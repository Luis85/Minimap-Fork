import { shallowRef } from 'vue'
import { api } from '../app/api'
import { followOnce } from './use-followers'

/**
 * Welche Sandboxes vor dem Beenden noch umziehen (sandbox-projekt/09). Die Startseite kann erst währenddessen
 * entstehen, darum fragt sie den Stand; ein Ereignis, das der Antwort zuvorkam, ist neuer.
 */
export function useSandboxMoving() {
  const names = shallowRef<readonly string[]>([])
  const follow = followOnce(() => {
    let heard = false
    const stop = api.sandbox.onMovingChanged((moving) => {
      heard = true
      names.value = moving
    })
    // Ohne Antwort zeigt das Fenster nichts; das nächste Ereignis bringt den Stand.
    void api.sandbox.moving().then(
      (moving) => void (heard || (names.value = moving)),
      () => {}
    )
    return [stop]
  })
  return { names, follow }
}
