/**
 * Blendet von einem Stand der Seite in den nächsten über, statt zu springen (remote-control/354). Das macht der Browser
 * selbst: Was gleich bleibt, sieht dabei gleich aus. Kann er es nicht oder sieht niemand zu, gilt der neue Stand sofort.
 */
import { nextTick } from 'vue'

export async function fadeOver(change: () => void): Promise<void> {
  if (document.hidden || typeof document.startViewTransition !== 'function') return change()
  const { ready, updateCallbackDone } = document.startViewTransition(async () => {
    change()
    // Erst zeichnet Vue die Liste, dann rückt `use-steady-scroll` die Leseposition nach.
    await nextTick()
    await nextTick()
  })
  // Übersprungen, etwa weil schon der nächste Übergang beginnt: Der Stand gilt trotzdem.
  ready.catch(() => undefined)
  await updateCallbackDone
}
