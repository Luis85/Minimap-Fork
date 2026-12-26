/**
 * Die Ansicht, an der `ViewHost.frame.test.ts` den Vertrag prüft (oberflaechen-architektur/22): Sie kennt nur ihn und
 * die Typ-ID ihres Ziels, keinen Store und keine andere Ansicht. Was diese Datei importiert, prüft der Test.
 */
import { defineComponent, h, type PropType } from 'vue'
import type { ViewProps, ViewTarget } from '@src/renderer/src/frame/view-contract'

/** Zeigt auf Klick ein Ziel (`answered` bekommt die Antwort des Rahmens) oder sagt etwas an. */
export const probeView = (answered: (shown: boolean) => void) =>
  defineComponent({
    inheritAttrs: false,
    emits: ['close'],
    props: { frame: { type: Object as PropType<ViewProps['frame']>, required: true } },
    setup(props) {
      const go = async (target: ViewTarget) => answered(await props.frame.navigate(target))
      return () => [
        h('button', { id: 'go', onClick: () => go({ view: 'canvas.other' }) }),
        h('button', { id: 'go-wrong', onClick: () => go({ view: 'canvas.fehlt' }) }),
        h('button', { id: 'go-params', onClick: () => go({ view: 'canvas.counted', params: { count: 1 } }) }),
        h('button', { id: 'say', onClick: () => props.frame.announce('Drei Einträge') })
      ]
    }
  })
