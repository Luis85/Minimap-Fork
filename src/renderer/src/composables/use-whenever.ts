/** Auf einen Stand warten, auch dort, wo gerade eine Komponente abgebaut wird. Für Module ohne Vue, die ihn hereingereicht bekommen. */
import { effectScope, watch } from 'vue'

/**
 * Ruft `run` noch im selben Schritt, sobald `isTrue` gilt, auch wenn es schon gilt; zurück kommt das Abmelden. Es hängt
 * an keiner Komponente und endet nur damit.
 */
export const whenever = (isTrue: () => boolean, run: () => void): (() => void) => {
  const scope = effectScope(true)
  scope.run(() => watch(isTrue, (now) => now && run(), { flush: 'sync', immediate: true }))
  return () => scope.stop()
}
