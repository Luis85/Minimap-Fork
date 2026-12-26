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
  const started = read(load)
  pending.set(load, started)
  // Erst nach dem Eintrag: Ein Lader, der wirft, statt abzulehnen, ist hier schon gescheitert.
  const done = (): void => void pending.delete(load)
  started.then(done, done)
  return started
}

async function read(load: ViewLoad): Promise<object> {
  // Ein Modul ohne `default` ist ein Fehlschlag; sonst wartete der Platz ohne Ende.
  const component: object | undefined = (await load()).default
  if (!component) throw new TypeError('view-module-without-default')
  loaded.set(load, component)
  return component
}

/**
 * Lädt vorab, was gleich da sein muss (`eager`, Entscheidung 101). Ein Fehlschlag zählt erst, wenn die Ansicht gezeigt
 * wird: Dann lädt sie noch einmal, und ihr Platz meldet ihn.
 */
export function loadEagerViews(views: readonly (Pick<ViewPart, 'load'> & { spec: { eager?: true } })[]): void {
  for (const { load, spec } of views) if (spec.eager && !loadedView(load)) loadView(load).catch(() => undefined)
}

/**
 * Ob ein von Vue gefangener Fehler (`onErrorCaptured`) beim Zeichnen entstand: aus `setup`, `render` oder beim Einsetzen
 * eines Bildes. So einer lässt eine Ansicht ausfallen, die noch nicht steht. Aus Ereignissen, Beobachtern und Hooks
 * bleibt sie stehen. In der gepackten App nennt Vue statt der Worte nur eine Adresse mit der Nummer (`…#runtime-1`).
 */
export const breaksView = (info: string): boolean =>
  /^(setup function|render function|component update)$|#runtime-(0|1|15)$/.test(info)

/** Eine Komponente, wie Vue sie intern führt; besteht ihr Bild allein aus einer anderen, steht diese in `component`. */
interface DrawnPart {
  readonly subTree: { readonly component: DrawnPart | null }
}

/**
 * Ob einer Ansicht, die schon steht, mit einem Fehler beim Zeichnen (`breaksView`) ihr ganzes Bild fehlt: Warf sie
 * selbst oder die Komponente, aus der allein ihr Bild besteht, setzt Vue einen leeren Kommentar an dessen Stelle. Wirft
 * ein anderer Teil, fehlt nur dieser. Beim Einsetzen (`component update`, `runtime-15`) bricht Vue mittendrin ab und
 * nimmt nichts weg: Das alte Bild steht noch, und das nächste Zeichnen setzt es fort.
 */
export function losesPicture(info: string, view: DrawnPart, failed: DrawnPart | undefined): boolean {
  if (/^component update$|#runtime-15$/.test(info)) return false
  for (let part: DrawnPart | null = view; part; part = part.subTree.component) if (part === failed) return true
  return false
}
