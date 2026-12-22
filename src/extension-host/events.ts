/**
 * Ereignisse im Erweiterungs-Host mit Nachlesen (ADR 0027, Q34, erweiterungen/12): Alle Haupt-Teile hören über diese
 * eine Stelle (`on`), die je Name einmal beim Kern abonniert. Nach einer Trennung wegen `slow-consumer` gibt der Kern
 * dem neuen Host den Cursor des vorigen; `catchUp` liest damit über `events.since` nach und gibt jedes Ereignis den
 * Handlern, die es hören. Was live kommt, während nachgelesen wird, wartet und kommt danach, ohne Doppel: Ein
 * Ereignis, das nicht nach dem letzten nachgelesenen kommt, fällt weg.
 *
 * Mit `where` (architecture/124) meldet `on` je Name und Filter einmal beim Kern an und gibt jedem Handler nur, was zu
 * seinem Filter passt. Ein Ereignis, das zu mehreren Filtern passt, kommt dabei mehrfach an; jedes nach dem ersten mit
 * derselben `id` fällt weg.
 *
 * `expired` (der Cursor ist nicht mehr im Journal): Dann fehlt, was dazwischen war. Die Erweiterungen starteten mit dem
 * neuen Host ohnehin neu (`activate`) und lesen dort ihren Stand; mehr tut der Host nicht.
 */
import type { EventId } from '../shared/brands'
import type { CoreEvent } from '../shared/contract/events'
import { onceVia, type EventsApi, type OnOptions } from '../shared/contract/events/subscribe'
import { matchesWhere, whereKey, type WhereData } from '../shared/contract/events/where'
import { catchUp } from '../shared/extension-api/catch-up'

type Handler = (event: CoreEvent) => void

/** Die Nummer einer `id` (`<startkennung>:<nummer>`) im selben Start, sonst keine. */
function numberIn(id: EventId, boot: string): number | undefined {
  const [start, number] = id.split(':')
  return start === boot ? Number(number) : undefined
}

/** Ob `id` nach `cursor` kam; aus einem anderen Start gilt es als neu. */
function after(id: EventId, cursor: EventId): boolean {
  const boot = cursor.split(':')[0] ?? ''
  const [number, last] = [numberIn(id, boot), numberIn(cursor, boot)]
  return number === undefined || last === undefined || number > last
}

export interface HostEvents extends Pick<EventsApi, 'on' | 'once' | 'since'> {
  /** Liest ab `cursor` nach und gibt jedes Ereignis den Handlern, die es hören. */
  catchUp(cursor: EventId): Promise<{ readonly cursor: EventId } | { readonly reason: 'expired' }>
  /** Hält, was live kommt, bis `catchUp` oder `release`: So kommt nichts doppelt, was das Nachlesen noch bringt. */
  hold(): void
  /** Gibt das Gehaltene ohne Nachlesen weiter. */
  release(): void
}

export function hostEvents(events: EventsApi): HostEvents {
  const handlers = new Map<string, Map<Handler, WhereData | undefined>>()
  /** Je Name und Filter beim Kern angemeldet. */
  const asked = new Set<string>()
  /** Während nachgelesen wird: was live kam. */
  let waiting: CoreEvent[] | undefined
  /** Das zuletzt nachgelesene Ereignis: Was live nicht danach kommt, hatten die Handler schon. */
  let caughtUp: EventId | undefined
  /** Das zuletzt live angekommene: Passt es zu mehreren Filtern, kommt es mehrfach hintereinander. */
  let lastLive: EventId | undefined

  const dispatch = (event: CoreEvent): void => {
    for (const [handler, where] of handlers.get(event.name) ?? []) {
      if (matchesWhere(event.payload, where)) handler(event)
    }
  }
  const live = (event: CoreEvent): void => {
    if (event.id === lastLive) return
    lastLive = event.id
    if (waiting) return void waiting.push(event)
    if (!caughtUp || after(event.id, caughtUp)) dispatch(event)
  }

  function on(name: string, handler: Handler, options?: OnOptions<unknown>): () => void {
    const where = options?.where as WhereData | undefined
    const key = `${name}\n${whereKey(where)}`
    if (!asked.has(key)) {
      asked.add(key)
      ;(events.on as (name: string, handler: Handler, options?: OnOptions<unknown>) => () => void)(name, live, options)
    }
    let known = handlers.get(name)
    if (!known) {
      known = new Map()
      handlers.set(name, known)
    }
    // Ein eigenes Objekt je Anmeldung: Derselbe Handler zweimal angemeldet bleibt zweimal.
    const own: Handler = (event) => handler(event)
    known.set(own, where)
    const mine = known
    return () => void mine.delete(own)
  }

  return {
    on: on as EventsApi['on'],
    once: onceVia(on as EventsApi['on']),
    since: (cursor) => events.since(cursor),
    hold() {
      waiting ??= []
    },
    release() {
      const arrived = waiting ?? []
      waiting = undefined
      for (const event of arrived) live(event)
    },
    async catchUp(cursor) {
      // Was schon gehalten wird (`hold`), bleibt dabei: Das Nachlesen entscheidet, was davon neu ist.
      waiting ??= []
      const read = await catchUp(events, cursor, dispatch)
      const arrived = waiting
      waiting = undefined
      caughtUp = 'reason' in read ? undefined : read.cursor
      for (const event of arrived) live(event)
      return read
    }
  }
}
