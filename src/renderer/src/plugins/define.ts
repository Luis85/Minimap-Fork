/**
 * Der Renderer-Teil einer Kern-Erweiterung (erweiterungen/03, Architektur §2, Spike 02): je Seite der Erweiterung
 * ihre Komponente und je Befehl des Fensters eine Fabrik für seinen Handler. Ohne Vue: Der Rahmen
 * (`components/frame/MainPages.vue`, `EnvironmentView.vue`) setzt die Teile ein; nur er importiert diesen Ordner
 * (Zone `renderer-plugins`). Symbole der Befehle stehen in den Daten (`icon` in `src/shared/plugins/define.ts`).
 */
import type { Plugin } from '../../../shared/plugins/define'

/**
 * Eine Seite: gleich geladen (`component`) oder erst beim Öffnen (`load`). Als `object`, weil ein reines Modul
 * den Typ `Component` aus vue nicht importieren darf; `MainPages.vue` liest es als Komponente.
 */
export type PageLoader = { readonly component: object } | { readonly load: () => Promise<{ default: object }> }

/** Die Befehle der Erweiterung, die ans Fenster gehen. */
type WindowCommands<P extends Plugin> = {
  [K in keyof P['menuCommands']]: P['menuCommands'][K] extends { window: true } ? K : never
}[keyof P['menuCommands']] &
  string

interface RendererPlugin<P extends Plugin = Plugin> {
  readonly plugin: P
  /** Je Seite der Erweiterung ihre Komponente; fehlt eine, scheitert die Typprüfung. */
  readonly pages: { readonly [K in keyof P['pages']]: PageLoader }
  /**
   * Je Befehl des Fensters eine Fabrik für den Handler, im Setup der Umgebung im Effekt-Bereich der Erweiterung
   * gerufen (darf Composables nutzen, `usePluginScopes`); fehlt einer, scheitert die Typprüfung.
   * @unstable Composables des Kerns (etwa `useSidebarActions().openPage`) bis API v1 (erweiterungen/09); nur für
   * Kern-Erweiterungen (`docs/breaking-changes.md`, erweiterungen/04).
   */
  readonly commands: { readonly [K in WindowCommands<P>]: () => () => void }
}

export function defineRendererPlugin<P extends Plugin>(
  plugin: P,
  part: Omit<RendererPlugin<P>, 'plugin'>
): RendererPlugin<P> {
  return { plugin, ...part }
}

/** Je Erweiterung der Liste ihr Renderer-Teil, in derselben Folge. */
export type RendererPartsOf<L extends readonly Plugin[]> = { readonly [I in keyof L]: RendererPlugin<L[I]> }
