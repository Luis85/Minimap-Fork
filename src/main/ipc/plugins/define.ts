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
import { startOrder } from '../../../shared/plugins/order'
import { Scope, type ParentScope } from '../../lifecycle'
import type { Disposable } from '../../ports/disposable'
import type { Logger } from '../../ports/logger'
import type { AppRouter } from '../sender'
import type { MainContributions } from './contributions'

/** Die Erweiterungen, die `P` in seinen Daten nutzt (`uses`). */
type UsesOf<P extends Plugin> = NonNullable<P['uses']>[number]

/** Was ein Haupt-Teil bietet; ein Nutzer nennt den Teil selbst und bekommt so den Typ (Q22). */
export type AnyMainPlugin<Provided = unknown> = MainPlugin<Plugin, never, Provided, unknown>

/** Je genutzter Erweiterung ihr Dienst. */
type UsedOf<U> = { readonly [K in keyof U]: U[K] extends AnyMainPlugin<infer Provided> ? Provided : never }

/** Was ein Haupt-Teil von sich selbst und den genutzten Erweiterungen bekommt. */
interface Own<Provided, U> {
  readonly provided: Provided
  readonly used: UsedOf<U>
}

/** Ohne Dienst und ohne genutzte Erweiterung darf `own` fehlen (Systemmonitor). */
type OwnArgs<Provided, U> = [Provided] extends [undefined]
  ? [keyof U] extends [never]
    ? [own?: Own<Provided, U>]
    : [own: Own<Provided, U>]
  : [own: Own<Provided, U>]

interface MainPlugin<P extends Plugin, Parts, Provided, U> {
  readonly plugin: P
  /**
   * Je Erweiterung aus `uses` der Daten ihr Haupt-Teil (Q22): Ihr Dienst kommt typisiert als `used`, gestartet
   * wird sie vorher. Zwei Teile, die sich gegenseitig nennen, übersetzen nicht (ein Kreis ohne Typ).
   */
  readonly uses?: U
  /**
   * Baut die Dienste der Erweiterung, bevor ihre Routen und die Erweiterungen starten, die sie nutzen. Was
   * `scope.own` bekommt, endet mit der Erweiterung, auch beim Abschalten (Q11).
   */
  provides?(parts: Parts, used: UsedOf<U>, scope: Pick<Scope, 'own'>): Provided
  /**
   * @unstable `parts` reicht Ports und Dienste des Kerns durch, bis API v1 (erweiterungen/09) ein Kontextobjekt
   * bringt; nur für Kern-Erweiterungen (`docs/breaking-changes.md`, erweiterungen/04).
   */
  routes(
    router: AppRouter,
    parts: Parts,
    ...own: OwnArgs<Provided, U>
  ): { readonly [A in keyof P['contract']]: Disposable }
  /** Beiträge zu Beenden, Hintergrund, Sessions, offenen Ordnern und Tray (`./contributions.ts`). */
  contributes?(own: Own<Provided, U>): MainContributions
}

export function defineMainPlugin<
  P extends Plugin,
  Parts,
  Provided = undefined,
  const U extends { readonly [K in UsesOf<P>]: AnyMainPlugin } = { readonly [K in UsesOf<P>]: AnyMainPlugin }
>(plugin: P, part: Omit<MainPlugin<P, Parts, Provided, U>, 'plugin'>): MainPlugin<P, Parts, Provided, U> {
  return { plugin, ...part }
}

/** Je Erweiterung der Liste ihr Haupt-Teil, in derselben Folge; was er braucht, prüft `startMainPlugins`. */
export type MainPartsOf<L extends readonly Plugin[]> = {
  readonly [I in keyof L]: MainPlugin<L[I], never, unknown, unknown>
}

type Intersect<U> = (U extends unknown ? (x: U) => void : never) extends (x: infer I) => void ? I : never

/** Was ein Teil braucht; braucht er nichts (`unknown`), nichts: Sonst schluckte die Vereinigung alle anderen. */
type PartsOfOne<T> =
  T extends MainPlugin<Plugin, infer Parts, unknown, unknown>
    ? unknown extends Parts
      ? Record<never, never>
      : Parts
    : never

/** Was alle Haupt-Teile der Liste zusammen brauchen; aus einer leeren Liste nichts. */
export type PartsOf<L extends readonly AnyMainPlugin[]> = [L[number]] extends [never]
  ? unknown
  : Intersect<{ [I in keyof L]: PartsOfOne<L[I]> }[number]>

/**
 * Die Ports aller Haupt-Teile der Liste (`parts.ports`): Ein Port, den nur eine Erweiterung braucht, steht in ihren
 * `Parts` unter `ports`; der Zusammenbau reicht das Bündel aus `AppParts.pluginPorts` durch, ohne es zu kennen.
 * Kommt ein Port hinzu, ändern sich der Eintrag der Erweiterung und die Adapter (`app/host-parts.ts`), nicht
 * `routes/all.ts` und `app/compose.ts` (erweiterungen/05).
 */
export type PortsOf<L extends readonly AnyMainPlugin[]> =
  PartsOf<L> extends { ports: infer Ports } ? Ports : Record<never, never>

/** Wohin die Beiträge der Erweiterungen gehen (`createPluginContributions`). */
type ContributionSink = { add(id: string, contributions: MainContributions): Disposable }

export interface StartOptions {
  parent?: ParentScope | undefined
  contributions?: ContributionSink | undefined
}

/**
 * Startet einzelne Haupt-Teile der Liste, jeden in einem eigenen Kind-`Scope`: erst seine Dienste (`provides`), dann
 * seine Routen, dann seine Beiträge. Wer eine andere Erweiterung nutzt, bekommt deren Dienst vom letzten Start; die
 * Folge wählt der Aufrufer (`startOrder`, `switchedOrder`). Je Erweiterung (`id`) ihr Bereich; er endet mit
 * `parent` oder vorher für sich, wenn sie abgeschaltet wird.
 */
export function mainPluginStarter<L extends readonly AnyMainPlugin[]>(
  list: L,
  router: AppRouter,
  parts: PartsOf<L>,
  log: Pick<Logger, 'error'>,
  { parent, contributions }: StartOptions = {}
) {
  // Je Teil mit seinen eigenen Typen; hier zählt nur, dass `parts` allen genügt (geprüft an der Signatur).
  type Runnable = MainPlugin<Plugin, PartsOf<L>, unknown, Readonly<Record<string, unknown>>>
  const byId = new Map(list.map((part) => [part.plugin.id, part as unknown as Runnable] as const))
  const provided = new Map<string, unknown>()
  return {
    plugins: list.map(({ plugin }): Plugin => plugin),
    start(id: string): Scope | undefined {
      const part = byId.get(id)
      if (!part) return undefined
      const scope = new Scope(log, `Erweiterung ${id}`, parent)
      const used = Object.fromEntries((part.plugin.uses ?? []).map((name) => [name, provided.get(name)]))
      const own = { provided: part.provides?.(parts, used as never, scope), used: used as never }
      provided.set(id, own.provided)
      for (const area of Object.values<Disposable>(
        part.routes(router, parts, ...([own] as OwnArgs<unknown, Readonly<Record<string, unknown>>>))
      ))
        scope.own(area)
      const contributed = part.contributes?.(own)
      if (contributed && contributions) scope.own(contributions.add(id, contributed))
      return scope
    }
  }
}

/**
 * Startet die Haupt-Teile in Abhängigkeitsfolge (`startOrder`, Q22) mit `mainPluginStarter`. Eine Erweiterung, die
 * „braucht X“ oder in einem Kreis steht, startet nicht und hat keinen Bereich. Mit dem Schalter der Liste startet
 * `switchMainPlugins` (`./switch.ts`, erweiterungen/07).
 */
export function startMainPlugins<L extends readonly AnyMainPlugin[]>(
  list: L,
  router: AppRouter,
  parts: PartsOf<L>,
  log: Pick<Logger, 'error'>,
  options: StartOptions = {}
): ReadonlyMap<string, Scope> {
  const starter = mainPluginStarter(list, router, parts, log, options)
  const scopes = new Map<string, Scope>()
  for (const id of startOrder(starter.plugins).start) {
    const scope = starter.start(id)
    if (scope) scopes.set(id, scope)
  }
  // In der Folge der Liste, wie die Bereiche angemeldet sind; gestartet wurde in Abhängigkeitsfolge.
  return new Map(starter.plugins.flatMap(({ id }) => (scopes.has(id) ? [[id, scopes.get(id) as Scope] as const] : [])))
}
