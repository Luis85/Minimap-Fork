/**
 * Haupt-Teile der Kern-Erweiterungen starten beim ersten Gebrauch (erweiterungen/19, Q17): Beim Start meldet der
 * Host je Bereich ihres Vertrags (`plugin.contract`, Daten) nur Stellvertreter an; ihr Code läuft erst, wenn eine
 * Anfrage oder Nachricht kommt oder ein auslösender Beitrag gefragt wird. Dann einmal: erst die Teile aus `uses`, dann
 * `provides` und `routes` mit einem Router, der die Handler nur aufzeichnet, dann gehen Stellvertreter und Beiträge an
 * die echten. Ein Kanal außerhalb des Vertrags ist ein Fehlschlag.
 *
 * Beiträge (`lazyContributions`) stehen nur mit den Schlüsseln, die der Teil in `contributes` nennt. Was nur fragt, ob
 * etwas läuft (`running`, `keepsAlive`, `tray`, `trayArrived`), bleibt vor dem Start neutral; ohne Start läuft nichts.
 * Was Arbeit braucht (`environmentOpened`, `ownSessions`, `agentDelivery`, `reviewInbox`), startet sie; nennt der
 * Teil für `ownSessions` eine Antwort vor dem Start (`idle`), liest die nur und startet nichts.
 */
import { Failed } from '../../../shared/failure'
import type { Entry } from '../../../shared/contract/define'
import type { SessionId } from '../../../shared/brands'
import type { Disposable } from '../../ports/disposable'
import type { AppRouter } from '../sender'
import type { MainContributions } from './contributions'

type Handler = (input: unknown, sender: never) => unknown

/** Ein Router, der Handler je Kanal aufzeichnet, statt sie anzumelden; außerhalb von `channels` wirft er. */
export function recordingRouter(channels: ReadonlySet<string>) {
  const handlers = new Map<string, Handler>()
  const record = (entry: Entry, handler: unknown): void => {
    if (!channels.has(entry.channel)) throw new Error(`Kanal außerhalb des Vertrags: ${entry.channel}`)
    handlers.set(entry.channel, handler as Handler)
  }
  const none: Disposable = { dispose: () => undefined }
  const router = {
    area(contract: Readonly<Record<string, Entry>>, byName: Readonly<Record<string, unknown>>) {
      for (const [name, entry] of Object.entries(contract)) if (entry.kind !== 'event') record(entry, byName[name])
      return none
    },
    handle: (entry: Entry, handler: unknown) => (record(entry, handler), none),
    on: (entry: Entry, handler: unknown) => (record(entry, handler), none),
    serve: () => {
      throw new Error('serve gehört nicht in eine Erweiterung')
    }
  }
  return { router: router as unknown as AppRouter, handlers }
}

/** Die Kanäle eines Vertrags, je Eintrag mit Handler (Anfragen und Nachrichten). */
export const routedChannels = (contract: Readonly<Record<string, Readonly<Record<string, Entry>>>>): Set<string> =>
  new Set(
    Object.values(contract).flatMap((area) =>
      Object.values(area).flatMap((entry) => (entry.kind === 'event' ? [] : [entry.channel]))
    )
  )

/**
 * Meldet je Bereich des Vertrags Stellvertreter an: Jeder startet die Erweiterung (`activate`) und gibt an den
 * aufgezeichneten Handler weiter. Startet sie nicht, bekommt die Anfrage `not-running`.
 */
export function proxyRoutes(
  router: AppRouter,
  contract: Readonly<Record<string, Readonly<Record<string, Entry>>>>,
  activate: () => ReadonlyMap<string, Handler> | undefined
): Disposable[] {
  return Object.values(contract).map((area) => {
    const proxies = Object.fromEntries(
      Object.entries(area).flatMap(([name, entry]) => {
        if (entry.kind === 'event') return []
        const proxy = (input: unknown, sender: never) => {
          const handler = activate()?.get(entry.channel)
          if (!handler) throw new Failed('not-running')
          return handler(input, sender)
        }
        return [[name, proxy] as const]
      })
    )
    return router.area(area, proxies as never)
  })
}

/** Ein Beitrag mit `own` vorn; als Methode, damit ein Teil mit eigenem `own` in die Liste aller passt. */
type Contribution<O, C> = C extends (...args: infer A) => infer R
  ? { bivariant(own: O, ...args: A): R }['bivariant']
  : { bivariant(own: O): C | undefined }['bivariant']

/**
 * Die Beiträge eines Haupt-Teils als Satz von Funktionen mit `own` als erstem Argument (erweiterungen/19): Welche er
 * bietet, steht ohne Code fest; `reviewInbox` gibt das Objekt.
 */
export type Contributes<O> = {
  readonly [K in keyof MainContributions]?: Contribution<O, NonNullable<MainContributions[K]>>
}

/** Antworten eines Teils vor seinem Start, ohne ihn zu starten (die Startseite fragt die Sessions jedes Ordners). */
export interface IdleContributions {
  ownSessions?(): Promise<ReadonlySet<SessionId>>
}

/**
 * Die Beiträge einer Erweiterung vor und nach ihrem Start, als ein Eintrag im Behälter, nur mit den Schlüsseln aus
 * `contributes`: Neutrale Fragen lesen nur, was schon gestartet ist (`started`); auslösende starten sie
 * (`activate`), außer `idle` antwortet vorher. Startet sie nicht, antworten auch die auslösenden neutral; die
 * Zustellung gibt dann `undefined`, damit der Workflow ablehnt.
 */
export function lazyContributions<O>(
  contributes: Contributes<O>,
  started: () => O | undefined,
  activate: () => O | undefined,
  idle: IdleContributions = {}
): MainContributions {
  const { running, closing, keepsAlive, tray, trayArrived } = contributes
  const { ownSessions, environmentOpened, agentDelivery, reviewInbox } = contributes
  const none: ReadonlySet<SessionId> = new Set()
  const facade: MainContributions = {}
  /** Mit `own` der laufenden Erweiterung, sonst die neutrale Antwort. */
  const ifStarted = <R>(own: O | undefined, call: (own: O) => R, neutral: R): R => (own ? call(own) : neutral)
  if (running) facade.running = () => ifStarted(started(), running, 0)
  if (closing) facade.closing = (count) => ifStarted(started(), (own) => closing(own, count), '')
  if (keepsAlive) facade.keepsAlive = () => ifStarted(started(), keepsAlive, false)
  if (tray) facade.tray = () => ifStarted(started(), tray, undefined)
  if (trayArrived) facade.trayArrived = () => ifStarted(started(), trayArrived, undefined)
  if (ownSessions) {
    /** Einmal gelesen, wie die laufende Zustellung ihre Journale einmal liest. */
    let before: Promise<ReadonlySet<SessionId>> | undefined
    const beforeStart = idle.ownSessions
    facade.ownSessions = () => {
      const own = started()
      if (own) return ownSessions(own)
      if (beforeStart) return (before ??= beforeStart())
      return ifStarted(activate(), ownSessions, Promise.resolve(none))
    }
  }
  if (environmentOpened)
    facade.environmentOpened = (root) =>
      ifStarted(activate(), (own) => environmentOpened(own, root), { dispose: () => undefined })
  if (agentDelivery)
    facade.agentDelivery = (environment, message) =>
      ifStarted(activate(), (own) => agentDelivery(own, environment, message), undefined)
  // Als Getter: Erst wer fragt, startet sie; ein Kopieren des Eintrags darf das nicht.
  if (reviewInbox)
    Object.defineProperty(facade, 'reviewInbox', {
      enumerable: true,
      get: () => ifStarted(activate(), reviewInbox, undefined)
    })
  return facade
}
