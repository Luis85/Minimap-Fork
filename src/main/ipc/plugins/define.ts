/**
 * Der Haupt-Teil einer Kern-Erweiterung (erweiterungen/03, Architektur §2, Spike 02). `routes` meldet je Bereich
 * des Vertrags der Erweiterung seine Handler mit `router.area` an und liefert je Bereich ein `Disposable`; fehlt ein
 * Bereich in der Rückgabe, scheitert die Typprüfung, fehlt ein Handler im Bereich, scheitert sie in `router.area`.
 * `Parts` nennt, was der Teil aus dem Zusammenbau braucht; `startMainPlugins` verlangt die Schnittmenge aller
 * `Parts` der Liste, `routeAll` prüft so beim Übersetzen, dass es alles gibt.
 *
 * Jeder Teil läuft in einem eigenen Kind-`Scope`: Abschalten (`dispose`) gibt frei, was er angemeldet hat (Q11).
 */
import type { Plugin } from '../../../shared/plugins/define'
import { Scope, type ParentScope } from '../../lifecycle'
import type { Disposable } from '../../ports/disposable'
import type { Logger } from '../../ports/logger'
import type { AppRouter } from '../sender'

interface MainPlugin<P extends Plugin, Parts> {
  readonly plugin: P
  /**
   * @unstable `parts` reicht Ports und Dienste des Kerns durch, bis API v1 (erweiterungen/09) ein Kontextobjekt
   * bringt; nur für Kern-Erweiterungen (`docs/breaking-changes.md`, erweiterungen/04).
   */
  routes(router: AppRouter, parts: Parts): { readonly [A in keyof P['contract']]: Disposable }
}

export function defineMainPlugin<P extends Plugin, Parts>(
  plugin: P,
  part: Omit<MainPlugin<P, Parts>, 'plugin'>
): MainPlugin<P, Parts> {
  return { plugin, ...part }
}

/** Je Erweiterung der Liste ihr Haupt-Teil, in derselben Folge; was er braucht, prüft `startMainPlugins`. */
export type MainPartsOf<L extends readonly Plugin[]> = { readonly [I in keyof L]: MainPlugin<L[I], never> }

type Intersect<U> = (U extends unknown ? (x: U) => void : never) extends (x: infer I) => void ? I : never

/** Was alle Haupt-Teile der Liste zusammen brauchen; aus einer leeren Liste nichts. */
type PartsOf<L extends readonly MainPlugin<Plugin, never>[]> = [L[number]] extends [never]
  ? unknown
  : Intersect<{ [I in keyof L]: L[I] extends MainPlugin<Plugin, infer Parts> ? Parts : never }[number]>

/**
 * Meldet die Routen jedes Haupt-Teils in einem eigenen Kind-`Scope` an. Der Bereich einer Erweiterung endet mit
 * `parent` oder vorher für sich, wenn sie abgeschaltet wird; je Erweiterung (`id`) ihr Bereich.
 */
export function startMainPlugins<L extends readonly MainPlugin<Plugin, never>[]>(
  list: L,
  router: AppRouter,
  parts: PartsOf<L>,
  log: Pick<Logger, 'error'>,
  parent?: ParentScope
): ReadonlyMap<string, Scope> {
  return new Map(
    list.map((part: MainPlugin<Plugin, PartsOf<L>>) => {
      const scope = new Scope(log, `Erweiterung ${part.plugin.id}`, parent)
      for (const area of Object.values<Disposable>(part.routes(router, parts))) scope.own(area)
      return [part.plugin.id, scope] as const
    })
  )
}
