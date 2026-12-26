/**
 * Der Code der Ansichten (oberflaechen-architektur/22): lädt je Lader einmal und merkt sich die Komponente. Eine schon
 * geladene Ansicht steht so im selben Zeichnen da wie ihr Platz (`ViewHost.vue`, Entscheidung 89).
 */
import type { ViewPart } from './view-contract'

/** Ab wann eine Ansicht oder Seite, deren Code noch lädt, die Ladeanzeige zeigt: Kommt sie früher, blitzt nichts auf. */
export const VIEW_LOADING_DELAY_MS = 300

type ViewLoad = ViewPart['load']

const loaded = new WeakMap<ViewLoad, object>()
const pending = new WeakMap<ViewLoad, Promise<object>>()

/** Die Komponente, wenn ihr Code schon da ist. */
export const loadedView = (load: ViewLoad): object | undefined => loaded.get(load)

/** Lädt die Komponente, auch für mehrere Plätze zugleich nur einmal. Ein Fehlschlag bleibt nicht: Der nächste Aufruf lädt neu. */
export function loadView(load: ViewLoad): Promise<object> {
  const running = pending.get(load)
  if (running) return running
  const started = (async () => {
    try {
      // Ein Modul ohne `default` ist ein Fehlschlag; sonst wartete der Platz ohne Ende.
      const component: object | undefined = (await load()).default
      if (!component) throw new TypeError('view-module-without-default')
      loaded.set(load, component)
      return component
    } finally {
      pending.delete(load)
    }
  })()
  pending.set(load, started)
  return started
}

/**
 * Lädt vorab, was gleich da sein muss (`eager`, Entscheidung 101). Ein Fehlschlag zählt erst, wenn die Ansicht gezeigt
 * wird: Dann lädt sie noch einmal, und ihr Platz meldet ihn.
 */
export function loadEagerViews(views: readonly (Pick<ViewPart, 'load'> & { spec: { eager?: true } })[]): void {
  for (const { load, spec } of views) if (spec.eager && !loadedView(load)) loadView(load).catch(() => undefined)
}

/**
 * Ob ein von Vue gefangener Fehler (`onErrorCaptured`) die Ansicht ausfallen lässt: aus `setup`, `render` oder beim
 * Einsetzen ihres Bildes. Aus Ereignissen, Beobachtern und Hooks bleibt sie stehen. In der gepackten App nennt Vue statt
 * der Worte nur eine Adresse mit der Nummer (`…#runtime-1`).
 */
export const breaksView = (info: string): boolean =>
  /^(setup function|render function|component update)$|#runtime-(0|1|15)$/.test(info)
