/**
 * Der Ansichts-Vertrag (oberflaechen-architektur/21, Plan „App-Rahmen als reine Hülle“): was der Renderer-Teil einer
 * Erweiterung je Ansicht gibt. Die Daten stehen ohne Vue in `src/shared/plugins/define.ts` (`PluginView`). Komponenten
 * stehen hier als `object`, wie in `plugins/define.ts`: Ein reines Modul importiert den Typ `Component` nicht.
 */
import type * as v from 'valibot'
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
}
