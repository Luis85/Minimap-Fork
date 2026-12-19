/**
 * Haupt-Teile der Kern-Erweiterungen starten beim ersten Gebrauch (erweiterungen/19, Q17): Beim Start meldet der
 * Host je Bereich ihres Vertrags (`plugin.contract`, Daten) nur Stellvertreter an; ihr Code läuft erst, wenn eine
 * Anfrage oder Nachricht kommt oder ein auslösender Beitrag gefragt wird. Dann einmal: erst die Teile aus `uses`, dann
 * `provides` und `routes` mit einem Router, der die Handler nur aufzeichnet, dann gehen Stellvertreter und Beiträge an
 * die echten. Ein Kanal außerhalb des Vertrags ist ein Fehlschlag.
 *
 * Beiträge vor dem Start (`lazyContributions`): Was nur fragt, ob etwas läuft (`running`, `keepsAlive`, `tray`,
 * `trayArrived`), bleibt neutral; ohne Start läuft nichts. Was Arbeit braucht (`environmentOpened`, `ownSessions`,
 * `agentDelivery`, `reviewInbox`), startet sie.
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

/**
 * Die Beiträge einer Erweiterung vor ihrem Start, als ein Eintrag im Behälter: Neutrale Fragen lesen nur, was
 * schon gestartet ist (`started`); auslösende starten sie (`activate`). Danach gehen alle an die echten Beiträge.
 */
export function lazyContributions(
  started: () => MainContributions | undefined,
  activate: () => MainContributions | undefined
): MainContributions {
  const none: ReadonlySet<SessionId> = new Set()
  return {
    running: () => started()?.running?.() ?? 0,
    closing: (count) => started()?.closing?.(count) ?? '',
    keepsAlive: () => started()?.keepsAlive?.() === true,
    tray: () => started()?.tray?.(),
    trayArrived: () => started()?.trayArrived?.(),
    ownSessions: () => activate()?.ownSessions?.() ?? Promise.resolve(none),
    environmentOpened: (root) => activate()?.environmentOpened?.(root) ?? { dispose: () => undefined },
    agentDelivery: (environment, message) =>
      activate()?.agentDelivery?.(environment, message) ?? Promise.resolve({ ok: false, failure: 'uncertain' }),
    get reviewInbox() {
      return activate()?.reviewInbox
    }
  }
}
