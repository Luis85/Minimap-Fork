/** Der Schalter für die Messung der Tastatur (remote-control/219): höchstens zehn Minuten, danach ist sie von selbst aus. */
import { effectScope, onScopeDispose, ref, type EffectScope } from 'vue'
import { remotePaths } from '../../../../shared/remote'
import { useMotionFrames } from './use-motion-frames'
import { isAppleTouch } from '../frame/status-bar'
import { useConnection } from './use-connection'

const LASTS_MS = 10 * 60_000

export function useMotion() {
  const { send } = useConnection()
  const on = ref(false)
  /** So viele Abläufe kamen am Rechner an. */
  const arrived = ref(0)
  let running: EffectScope | undefined
  let ends: ReturnType<typeof setTimeout> | undefined

  function toggle(wanted: boolean): void {
    running?.stop()
    running = undefined
    clearTimeout(ends)
    on.value = wanted
    if (!wanted) return
    arrived.value = 0
    // Losgelöst: Die Messung läuft weiter, wenn die Einstellungen zugehen.
    running = effectScope(true)
    running.run(() =>
      useMotionFrames((motion) => {
        void send(remotePaths.motion, motion).then((answer) => {
          if ('status' in answer && answer.status === 204) arrived.value += 1
        })
      })
    )
    ends = setTimeout(() => toggle(false), LASTS_MS)
  }
  onScopeDispose(() => toggle(false))
  /** Nur iOS verschiebt die Seite unter der Tastatur. */
  return { offered: isAppleTouch(), on, arrived, toggle }
}
