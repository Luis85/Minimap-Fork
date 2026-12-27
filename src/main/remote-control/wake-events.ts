/**
 * Hört für einen Chat auf die Ereignisse und Dateien, die sein Agent abonniert hat (remote-control/138), und merkt sich, was
 * eintrat. Was kam, während Minimap nicht lief, liest es im Journal nach; der Cursor steht in der Ablage. Geweckt wird in
 * `wakes.ts`.
 */
import type { CoreEvent } from '../../shared/contract/events'
import { isCoreName, wakes, wakesOf } from '../../shared/workflows/trigger-events'
import { BRANCH_PUSHED, COMMIT_EVENTS } from '../../shared/workflows/required-filter'
import { asObject } from '../../shared/util/as-object'
import { linkKey, type LinkRef } from '../../shared/sessions/chat-links'
import type { EventWakes, HeardEvent, Subscription, WakeNews } from '../ports/chat-wakes'
import type { Disposable } from '../ports/disposable'
import type { NativeItem, RemoteSources, WakeFeed } from './sources'
import { followFile, markOf, type FollowedFile, type ToolEvent } from './wake-file'
import { byEvent, eventLine, fileLine } from './wake-line'
import { MERGED, withoutDone } from './wake-links'
import { ownDoings } from './wake-own'

/** So viele Seiten liest es höchstens nach. */
const PAGES = 50
/** So viele Commits merkt es sich, um denselben nicht zweimal zu melden. */
const HEADS = 50
/** Steht statt eines Commits: Der Branch ist fort. */
const GONE = 'gone'

interface FollowedEvents extends Disposable {
  note(tool: ToolEvent): void
  /** Sieht nach, ob sich eine abonnierte Datei geändert hat. */
  readFiles(): Promise<void>
}

interface Parts {
  item: NativeItem
  sources: Pick<RemoteSources, 'files' | 'watcher' | 'log' | 'clock' | 'promptText' | 'events' | 'branchOf'>
  read(): EventWakes | undefined
  /** Ändert den gespeicherten Stand; ohne Abos geschieht nichts. */
  update(change: (events: EventWakes) => EventWakes): void
  /** Es gibt vielleicht etwas zu melden. */
  look(): void
}

/** Ein Abo, das mit der ersten Weckung endet, hört ab seinem ersten Treffer nicht mehr. */
const withNews = (events: EventWakes, news: readonly WakeNews[], heard: readonly string[]): EventWakes => {
  const known = new Set(events.news.map(({ id }) => id))
  const added = news.filter(({ id }) => !known.has(id))
  return {
    ...events,
    items: events.items.filter(({ id, once }) => !once || !added.length || !heard.includes(id)),
    news: [...events.news, ...added]
  }
}

/** Der neue Commit, den ein Ereignis nennt: Ihn melden bis zu drei Ereignisse. */
function headOf({ name, payload }: CoreEvent): NonNullable<EventWakes['heads']>[number] | undefined {
  const { branch, to, commit = to, change } = asObject(payload)
  if (typeof branch !== 'string') return undefined
  // Nach dem Merge verschwindet der Branch: Das gehört zum selben Vorgang.
  if (name === MERGED || change === 'deleted') return { event: name, branch, commit: GONE }
  return COMMIT_EVENTS.includes(name) && typeof commit === 'string' ? { event: name, branch, commit } : undefined
}
const isTwin = (events: EventWakes | undefined, head: ReturnType<typeof headOf>): boolean =>
  head?.event !== MERGED &&
  !!events?.heads?.some(
    ({ event, branch, commit }) => event !== head?.event && branch === head?.branch && commit === head.commit
  )
/** Auf einen gelöschten Branch hört nichts mehr. */
const isGone = ({ name, payload }: CoreEvent): boolean =>
  name === BRANCH_PUSHED && asObject(payload)['change'] === 'deleted'

export function followEvents({ item, sources, read, update, look }: Parts): FollowedEvents {
  const { environment } = item.entry
  const { files, watcher, clock, promptText, events: feed, log } = sources
  const own = ownDoings(item, clock.now, sources.branchOf)
  let disposed = false

  const fits = (to: { event: string; where?: HeardEvent['where'] | undefined }, event: CoreEvent): boolean =>
    to.event === event.name &&
    isCoreName(to.event) &&
    wakes(event, wakesOf({ kind: 'event', event: to.event, where: to.where ?? {} }, environment))
  /** Die Verknüpfungen, wegen denen ein Abo dieses Ereignis hört; bei einem Abo auf das Ereignis selbst keine. */
  function hitOf({ to, since, until }: Subscription, event: CoreEvent): LinkRef[] | undefined {
    if ('file' in to || event.at < since || event.at >= until) return undefined
    if ('event' in to) return fits(to, event) ? [] : undefined
    const links = to.heard.filter((link) => event.at >= link.since && link.events.some((one) => fits(one, event)))
    return links.length ? links : undefined
  }
  /** `live`: Es geschieht gerade; nur dann zählt, was der Chat eben tut. */
  function take(event: CoreEvent, live: boolean): void {
    if (live) own.see(event)
    const events = read()
    const hits = (events?.items ?? []).flatMap((one) => {
      const links = hitOf(one, event)
      return links ? [{ id: one.id, links: links.map(linkKey) }] : []
    })
    const heard = hits.map(({ id }) => id)
    const [first] = heard
    if (disposed || first === undefined) return
    const cursor = { id: event.id, at: event.at }
    const head = headOf(event)
    const mine = own.caused(event, live) || isTwin(events, head)
    const news = mine
      ? []
      : [
          {
            ...{ id: event.id, subscription: first, line: eventLine(event, promptText), by: byEvent(event) },
            ...(hits.every(({ links }) => links.length) && { links: hits.flatMap(({ links }) => links) })
          }
        ]
    update((now) => {
      const next = withNews(now, news, heard)
      const open = withoutDone(next.items, event)
      const items = isGone(event) ? open.filter(({ id, to }) => !('event' in to) || !heard.includes(id)) : open
      return { ...next, items, cursor, ...(head && { heads: [...(now.heads ?? []), head].slice(-HEADS) }) }
    })
    if (!mine) look()
  }

  /** Was live kommt, während das Journal noch gelesen wird, wartet; jedes Ereignis zählt einmal. */
  let early: CoreEvent[] | undefined = []
  async function catchUp({ since }: WakeFeed): Promise<void> {
    const start = read()?.cursor
    const known = new Set<string>()
    const wanted = (event: CoreEvent) => !!read()?.items.some((one) => hitOf(one, event))
    let from = start?.id
    for (let page = 0; page < PAGES && !disposed; page++) {
      let result = await since(from, wanted)
      // Der Cursor ist nicht mehr im Journal: Dann zählt die Zeit.
      if ('reason' in result) result = await since(undefined, (event) => wanted(event) && event.at > (start?.at ?? 0))
      if ('reason' in result) break
      for (const event of result.events) {
        known.add(event.id)
        take(event, false)
      }
      from = result.events.at(-1)?.id
      if (!result.more || !from) break
    }
    const waiting = early ?? []
    early = undefined
    for (const event of waiting) if (!known.has(event.id)) take(event, true)
  }
  const unhear = feed?.every((event) => {
    if (early) early.push(event)
    else take(event, true)
  })
  if (feed)
    void catchUp(feed).catch((error: unknown) => {
      early = undefined
      log.error('remote-control.wake.replay', error)
    })

  /** `mine`: Der Chat schrieb sie selbst; ihr Inhalt gilt dann als gemeldet. */
  async function readFile(id: string, mine = false): Promise<void> {
    const to = read()?.items.find((one) => one.id === id)?.to
    const seen = to && 'file' in to ? await markOf(files, environment, to.file) : undefined
    const now = read()?.items.find((one) => one.id === id)
    if (disposed || seen === undefined || !now || !('file' in now.to) || now.to.seen === seen) return
    const { file } = now.to
    if (!mine && clock.now() >= now.until) return
    const news = mine
      ? []
      : [{ id: `${id}:${seen}`, subscription: id, line: fileLine(file, promptText), by: { by: 'file' as const, file } }]
    update((events) =>
      withNews(
        { ...events, items: events.items.map((one) => (one.id === id ? { ...one, to: { file, seen } } : one)) },
        news,
        [id]
      )
    )
  }
  const followed: FollowedFile[] = (read()?.items ?? []).flatMap(({ id, to }) => {
    if (!('file' in to)) return []
    const mine = (): void =>
      void readFile(id, true).catch((error: unknown) => log.error('remote-control.wake.file', error))
    return [followFile(item, to.file, watcher, { changed: look, own: mine })]
  })

  return {
    note(tool) {
      own.note(tool)
      followed.forEach((file) => file.note(tool))
    },
    async readFiles() {
      for (const { id, to } of read()?.items ?? []) if ('file' in to) await readFile(id)
    },
    dispose() {
      disposed = true
      unhear?.()
      own.dispose()
      followed.forEach((file) => file.dispose())
    }
  }
}
