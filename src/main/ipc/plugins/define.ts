/**
 * Der Haupt-Teil einer Kern-Erweiterung (erweiterungen/03, Architektur §2, Spike 02). `routes` meldet je Bereich
 * des Vertrags der Erweiterung seine Handler mit `router.area` an und liefert je Bereich ein `Disposable`; fehlt ein
 * Bereich in der Rückgabe, scheitert die Typprüfung, fehlt ein Handler im Bereich, scheitert sie in `router.area`.
 * `Parts` nennt, was der Teil aus dem Zusammenbau braucht; `switchMainPlugins` verlangt die Schnittmenge aller
 * `Parts` der Liste, `routeAll` prüft so beim Übersetzen, dass es alles gibt.
 *
 * Jeder Teil läuft in einem eigenen Kind-`Scope`: Abschalten (`dispose`) gibt frei, was er angemeldet hat (Q11).
 */
import type { Plugin } from '../../../shared/plugins/define'
import type { FailureReason } from '../../../shared/plugins/failure'
import { Scope, type ParentScope } from '../../lifecycle'
import type { Disposable } from '../../ports/disposable'
import type { Logger } from '../../ports/logger'
import type { AppRouter } from '../sender'
import type { MainContributions } from './contributions'
import { lazyContributions, proxyRoutes, recordingRouter, routedChannels } from './core-activation'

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

/** Was nur mit einem `close()` zu Ende geht, etwa ein Journal auf der Platte. */
interface Closable {
  close(): Promise<void>
}

/**
 * Der Bereich der Erweiterung für ihre Dienste: Was `own` bekommt, endet mit ihr. Was `closes` bekommt, schließt
 * mit ihr; eingeschaltet startet sie erst wieder, wenn das fertig ist, sonst öffnete sie es zweimal (erweiterungen/08).
 */
export interface PluginScope extends Pick<Scope, 'own'> {
  closes<T extends Closable>(resource: T): T
}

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
  provides?(parts: Parts, used: UsedOf<U>, scope: PluginScope): Provided
  /**
   * @internal `parts` reicht Ports und Dienste des Kerns durch (nur Kern, nie im Typenpaket); welche Glieder je
   * Erweiterung erlaubt sind, hält `tests/lint/core-glieder.test.ts` fest (erweiterungen/19). Gerufen beim ersten
   * Gebrauch mit einem Router, der die Handler aufzeichnet (`./core-activation.ts`).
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

/**
 * Je Erweiterung der Liste ihr Haupt-Teil unter ihrer `id` (erweiterungen/19, `../../../shared/plugins/parts-by-id.ts`);
 * die Folge gibt die Liste (`inPluginOrder`), was er braucht, prüft `switchMainPlugins`.
 */
export type MainPartsById<L extends readonly Plugin[]> = {
  readonly [P in L[number] as P['id']]: MainPlugin<P, never, unknown, unknown>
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
  /** Ein Start beim ersten Gebrauch schlug fehl (erweiterungen/19): Der Schalter gleicht ab. */
  onFailed?: ((id: string, failure: FailureReason) => void) | undefined
}

/** Angemeldet mit seinem Bereich; gestartet wird beim ersten Gebrauch (`./core-activation.ts`). */
type StartResult = { ok: true; scope: Scope } | { ok: false; failure: FailureReason }

/** Was ein Start beim ersten Gebrauch ergibt: die echten Handler je Kanal und Beiträge. */
interface Activated {
  readonly handlers: ReadonlyMap<string, (input: unknown, sender: never) => unknown>
  readonly contributed: MainContributions | undefined
}

/**
 * Meldet einzelne Haupt-Teile der Liste an, jeden in einem eigenen Kind-`Scope`, und startet sie beim ersten Gebrauch
 * (erweiterungen/19): Bis dahin stehen nur Stellvertreter ihrer Bereiche und ihrer Beiträge. Beim Start erst, was sie
 * nutzt (`uses`), dann ihre Dienste (`provides`), dann ihre Routen, dann ihre Beiträge. Je Erweiterung (`id`) ihr
 * Bereich; er endet mit `parent` oder vorher für sich, wenn sie abgeschaltet wird. Wirft ihr Start, endet ihr Bereich,
 * die auslösende Anfrage bekommt `not-running`, und `onFailed` meldet `load-failed`. `closing` sagt, ob noch etwas von
 * ihr schließt.
 */
export function mainPluginStarter<L extends readonly AnyMainPlugin[]>(
  list: L,
  router: AppRouter,
  parts: PartsOf<L>,
  log: Pick<Logger, 'error'>,
  { parent, contributions, onFailed }: StartOptions = {}
) {
  // Je Teil mit seinen eigenen Typen; hier zählt nur, dass `parts` allen genügt (geprüft an der Signatur).
  type Runnable = MainPlugin<Plugin, PartsOf<L>, unknown, Readonly<Record<string, unknown>>>
  const byId = new Map(list.map((part) => [part.plugin.id, part as unknown as Runnable] as const))
  const provided = new Map<string, unknown>()
  /** Je angemeldeter Erweiterung ihr Start; `true`, wenn sie läuft. */
  const activators = new Map<string, () => boolean>()
  const closing = new Map<string, Promise<void>>()

  /** Merkt, was von `id` noch schließt; fertig, nimmt es sich heraus. */
  function track(id: string, done: Promise<void>): void {
    const all: Promise<void> = Promise.all([closing.get(id), done]).then(() => {
      if (closing.get(id) === all) closing.delete(id)
    })
    closing.set(id, all)
  }

  function pluginScope(id: string, scope: Scope): PluginScope {
    return {
      own: scope.own,
      closes(resource) {
        scope.own({
          dispose: () =>
            track(
              id,
              resource.close().catch((error: unknown) => log.error(`Erweiterung ${id} schließen`, error))
            )
        })
        return resource
      }
    }
  }

  /** Startet den Teil: erst, was er nutzt, dann Dienste, Routen (aufgezeichnet) und Beiträge. */
  function run(id: string, part: Runnable, scope: Scope): Activated {
    for (const name of part.plugin.uses ?? [])
      if (!activators.get(name)?.()) throw new Error(`Erweiterung ${name} läuft nicht`)
    const used = Object.fromEntries((part.plugin.uses ?? []).map((name) => [name, provided.get(name)]))
    const own = { provided: part.provides?.(parts, used as never, pluginScope(id, scope)), used: used as never }
    provided.set(id, own.provided)
    const recording = recordingRouter(routedChannels(part.plugin.contract))
    for (const area of Object.values<Disposable>(
      part.routes(recording.router, parts, ...([own] as OwnArgs<unknown, Readonly<Record<string, unknown>>>))
    ))
      scope.own(area)
    return { handlers: recording.handlers, contributed: part.contributes?.(own) }
  }

  return {
    plugins: list.map(({ plugin }): Plugin => plugin),
    start(id: string): StartResult | undefined {
      const part = byId.get(id)
      if (!part) return undefined
      const scope = new Scope(log, `Erweiterung ${id}`, parent)
      // Der Zustand gehört diesem Bereich: Aus und wieder an startet neu.
      let state: 'idle' | 'starting' | 'failed' | Activated = 'idle'
      const activate = (): Activated | undefined => {
        if (state === 'idle') {
          state = 'starting'
          try {
            state = run(id, part, scope)
          } catch (error) {
            log.error(`Erweiterung ${id} starten`, error)
            state = 'failed'
            provided.delete(id)
            scope.dispose()
            // Nach der laufenden Anfrage: Der Schalter gleicht ab, ohne in ihr zu enden.
            queueMicrotask(() => onFailed?.(id, 'load-failed'))
          }
        }
        return typeof state === 'object' ? state : undefined
      }
      const activator = () => activate() !== undefined
      activators.set(id, activator)
      scope.own({ dispose: () => void (activators.get(id) === activator && activators.delete(id)) })
      for (const area of proxyRoutes(router, part.plugin.contract, () => activate()?.handlers)) scope.own(area)
      const started = () => (typeof state === 'object' ? state.contributed : undefined)
      if (part.contributes && contributions)
        scope.own(
          contributions.add(
            id,
            lazyContributions(started, () => activate()?.contributed)
          )
        )
      return { ok: true, scope }
    },
    /** Was von `id` beim letzten Abschalten noch schließt; nichts mehr: `undefined`. */
    closing: (id: string): Promise<void> | undefined => closing.get(id)
  }
}
