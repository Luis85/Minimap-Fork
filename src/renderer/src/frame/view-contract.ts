/**
 * Der Ansichts-Vertrag (oberflaechen-architektur/21, 22, Plan „App-Rahmen als reine Hülle“): was der Renderer-Teil einer
 * Erweiterung je Ansicht gibt (`ViewPart`), was `ViewHost.vue` einer gezeigten Ansicht gibt (`ViewProps`) und an ihr
 * ruft (`ViewExposed`). Die Daten stehen ohne Vue in `src/shared/plugins/define.ts` (`PluginView`). Komponenten stehen
 * hier als `object`, wie in `plugins/define.ts`: Ein reines Modul importiert den Typ `Component` nicht. Die übrigen
 * Felder des Plans kommen mit dem Ticket, das sie zuerst braucht (Lebensdauer und Rückfrage: 23, schmale API: 25).
 */
import type * as v from 'valibot'
import type { ViewRegion } from '../../../shared/extension-api/api'
import type { PluginView } from '../../../shared/plugins/define'

/** Die Angaben einer Ansicht, wie ihr Schema sie liefert; ohne Schema keine. */
export type ViewParams<V extends PluginView> = V extends { readonly params: infer S extends v.GenericSchema }
  ? v.InferOutput<S>
  : Record<never, never>

/** Der Teil einer Ansicht im Fenster (`unstable`). Er liest Stores, keine Composables. */
export interface ViewPart<P = unknown> {
  /** Lädt ihre Komponente (`() => import(…)`), erst wenn eine Region sie zeigt. */
  readonly load: () => Promise<{ default: object }>
  /**
   * Ob sie diese Angaben zeigt; Pflicht für alle ohne `files`, die sich einen gemerkten Namen teilen
   * (`registerViews`). Sie bekommt die Angaben geprüft; was ihr Schema ablehnt, nimmt sie nie.
   */
  takes?(params: P): boolean
  /**
   * Wie dieser Inhalt heißt, etwa im Tab; gilt auch für einen, den gerade niemand zeichnet. Ohne sie, oder wenn sie
   * wirft, gilt `title` aus den Daten.
   */
  describe?(params: P): ViewFacts
}

/** Was der Rahmen über einen Inhalt weiß. */
interface ViewFacts {
  readonly title: string
}

/** Wohin eine Ansicht den Rahmen schickt: Typ-ID und Angaben, nie eine Komponente. */
export interface ViewTarget {
  readonly view: string
  readonly params?: object
}

/** Wo die Ansicht steht. */
export interface ViewPlace {
  /** `nested`: Eine andere Ansicht nimmt sie auf. Fokus und Esc gehen dann über die äußere. */
  readonly region: ViewRegion | 'nested'
  /** Die Hülle des Platzes, etwa das Feld samt Kopfzeile. */
  readonly shell: HTMLElement
  /** Ihr Platz hat die Tastatur. */
  readonly active: boolean
}

/** Was eine Ansicht vom Rahmen wünschen kann. Sie importiert dafür keinen Store. */
export interface FrameApi {
  /**
   * Zeigt ein Ziel, ein Eintrag im Verlauf; `false`: Es ging nicht, und nichts hat sich geändert. Bisher nur Seiten
   * ohne Angaben (oberflaechen-architektur/27).
   */
  navigate(target: ViewTarget): Promise<boolean>
  /** Sagt einen Satz für Bildschirmleser an. */
  announce(text: string): void
}

/** Die Props jeder gezeigten Ansicht. Will sie schließen, meldet sie das Ereignis `close`. */
export interface ViewProps<P = unknown> {
  /** Die Angaben, geprüft und ergänzt von ihrem Schema. */
  readonly params: P
  /** Montiert, aber gerade nicht zu sehen, auch weil die Ansicht darum es nicht ist oder `KeepAlive` sie weglegte. */
  readonly hidden: boolean
  /** Steht erst nach dem ersten Einhängen fest; ohne Platz `undefined`. */
  readonly place: ViewPlace | undefined
  readonly frame: FrameApi
}

/** Was der Rahmen an einer Ansicht ruft (`defineExpose`), alles wahlweise. */
export interface ViewExposed {
  /**
   * Nimmt den Fokus, nach dem Zeigen und wenn ihn nach einem Dialog niemand mehr hat; `false`: Sie hat keine Stelle
   * dafür, und er geht an die Hülle.
   */
  focus?(): boolean
  /**
   * Holt den Fokus nach einem Dialog, der Suche oder der Auswahl vom Auslöser zurück; `false`: Er bleibt dort. Ohne sie
   * bleibt er immer beim Auslöser (A6). Nur für eine Ansicht, in der danach gleich weitergetippt wird, wie im Terminal.
   * Eine eigene Methode statt einer Angabe neben `focus`: Das Terminal entscheidet je Fall (`focusStep`), einem Knopf
   * außerhalb nimmt es ihn, der Kopfzeile seines Feldes nicht.
   */
  refocus?(): boolean
  /** `true`: Die Ansicht hat Esc verbraucht; sonst entscheidet der Rahmen. */
  escape?(): boolean
}

/** Warum eine Ansicht nicht zu sehen ist (Entscheidung 106). */
export type ViewFailure =
  /** Ihr Code ließ sich nicht laden. */
  | 'load-failed'
  /** Sie warf beim Aufbau oder beim Zeichnen. */
  | 'render-failed'
  /** Niemand meldet die Typ-ID an. */
  | 'unknown-type'
  /** Ihr Schema lehnt die Angaben ab. */
  | 'invalid-params'
