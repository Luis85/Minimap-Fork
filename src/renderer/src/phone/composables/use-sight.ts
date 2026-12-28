/**
 * Sagt dem Rechner, welche Session hier gerade offen steht (remote-control/252), damit ein Agent „den Chat, in dem ich bin“
 * findet. Nur solange die Seite zu sehen ist und der Nutzer es mitteilt; danach meldet sie noch einmal, dass nichts mehr
 * offen ist. Kommt auch das nicht an, verfällt die letzte Meldung am Rechner von selbst.
 */
import { computed, ref, watch, type Ref } from 'vue'
import { SIGHT_MS, type RemoteSight } from '../../../../shared/remote/sight'
import { remotePaths } from '../../../../shared/remote'
import { useDomEvent, useInterval } from '../../composables/use-dom-event'
import { storedTelling, storeTelling } from '../defaults-store'
import { sessionInSight, type Route } from '../route'
import { useConnection } from './use-connection'

export function useSight(route: Readonly<Ref<Route>>) {
  const { paired, device, tell } = useConnection()
  const kept = ref(storedTelling())
  /** Ob der Nutzer es mitteilt; die Wahl gilt für dieses Gerät. */
  const telling = computed({
    get: () => kept.value,
    set(on: boolean) {
      kept.value = on
      storeTelling(on)
    }
  })
  const visible = ref(!document.hidden)
  let step = 0

  function report(shown: boolean): void {
    // Auch nach einem Neuladen größer als zuvor.
    step = Math.max(step + 1, Date.now())
    const session = shown ? sessionInSight(route.value) : undefined
    tell(remotePaths.sight, { shown, step, ...(session !== undefined && { session }) } satisfies RemoteSight)
  }
  /** Der Server ohne Fenster nimmt es nicht an. */
  const tells = computed(() => paired.value && visible.value && telling.value && !device.value.served)
  watch(
    [tells, () => sessionInSight(route.value)],
    ([on], [before]) => {
      if (on || before) report(on)
    },
    // Sofort, nicht erst mit dem nächsten Zeichnen: Im Hintergrund hält das Handy die Seite gleich an.
    { immediate: true, flush: 'sync' }
  )
  useInterval(
    () => report(true),
    SIGHT_MS,
    () => tells.value
  )
  useDomEvent('document', 'visibilitychange', () => (visible.value = !document.hidden))
  return { telling }
}
