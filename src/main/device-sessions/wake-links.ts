/**
 * Abos auf Verknüpfungen (remote-control/239): was je Art zählt, und welche Ziele ein Abo gerade
 * hört. Die Verknüpfungen selbst kennt `chat-links.ts`; hier steht, was aus ihrem heutigen Stand für die Abos folgt.
 */
import { asObject } from '../../shared/util/as-object'
import { linkKey, sameLink, type ChatLink, type LinkKind, type LinkRef } from '../../shared/sessions/chat-links'
import type { CoreEvent } from '../../shared/contract/events'
import type { WhereData } from '../../shared/contract/events/where'
import { BRANCH_PUSHED, heardFrom } from '../../shared/workflows/required-filter'
import type { EventWakes, HeardEvent, HeardLink, LinksHeard, Subscription } from '../ports/chat-wakes'

export const MERGED = 'pull-requests.merged'
const CLOSED = 'pull-requests.closed'
const REMOVED = 'worktrees.removed'
const OF_KIND: Partial<Record<LinkKind, readonly string[]>> = {
  'pull-request': [
    'pull-requests.check-failed',
    'pull-requests.checks-finished',
    'pull-requests.review-submitted',
    'pull-requests.conflict-changed',
    'pull-requests.comment-added',
    MERGED,
    CLOSED
  ],
  // Auf GitHub und in den Arbeitskopien; derselbe Commit zählt einmal.
  branch: [BRANCH_PUSHED, 'git.head-moved'],
  // Einen Konflikt in einem verknüpften Worktree meldet der Katalog nicht.
  worktree: ['git.branch-changed', REMOVED],
  feature: ['ticket.created', 'ticket.moved', 'feature.completed'],
  epic: ['ticket.created', 'ticket.moved', 'epic.completed'],
  ticket: ['ticket.moved', 'ticket.review-changed', 'ticket.changed'],
  'work-context': ['work-context.changed', 'work-context.access-revoked']
}

/** Eine Verknüpfung und wie Ereignisse ihr Ziel nennen (`LinkTarget.at`). */
type LinkNow = ChatLink & { at?: string | undefined }

/** Die Verknüpfungen eines Chats; über die Arten in `unread` ist gerade nichts bekannt. */
export interface LinksRead {
  links: readonly LinkNow[]
  unread: readonly LinkKind[]
}
interface Now {
  /** Ob es das Ereignis gibt, also seine Erweiterung läuft. */
  accepts(event: string): boolean
  now: number
}

/** Ob sich eine Auswahl auf diese Verknüpfung beziehen kann, bei „alle“ auf irgendeine Art. */
export function fitsLinks(links: LinksHeard['links'], only: readonly string[]): boolean {
  const known = links === 'all' ? Object.values(OF_KIND).flat() : (OF_KIND[links.kind] ?? [])
  return only.every((event) => known.includes(event))
}

function whereOf({ kind, id, at }: LinkNow): WhereData | undefined {
  // Ohne Nummer steht der Pull Request noch nicht auf GitHub.
  if (kind === 'pull-request') return /^\d+$/.test(id) ? { number: id } : undefined
  if (kind === 'branch') return { branch: id }
  if (kind === 'feature') return { feature: id }
  if (kind === 'epic') return { epic: id }
  if (kind === 'work-context') return { context: id }
  if (at === undefined) return undefined
  return kind === 'worktree' ? { checkout: at } : { ticket: at }
}
function eventsOf(link: LinkNow, only: readonly string[] | undefined, { accepts }: Now): HeardEvent[] {
  const { kind } = link
  const where = whereOf(link)
  if (!where) return []
  return (OF_KIND[kind] ?? [])
    .filter((event) => accepts(event) && (!only || only.includes(event)))
    .map((event) => ({ event, where: heardFrom(event, where) ?? where }))
}

/** Die Ziele eines Abos nach dem heutigen Stand. */
function heardNow(to: LinksHeard, own: readonly LinkRef[], { links, unread }: LinksRead, now: Now): HeardLink[] {
  const wanted = links.filter((link) =>
    // Ein eigenes Abo auf eine Verknüpfung geht dem auf alle vor; sonst wäre seine Auswahl wirkungslos.
    to.links === 'all' ? !own.some((one) => sameLink(one, link)) : sameLink(to.links, link)
  )
  const kept = to.heard.filter(({ kind }) => unread.includes(kind))
  return [
    ...kept,
    ...wanted.flatMap((link) => {
      if (unread.includes(link.kind) || to.over.includes(linkKey(link))) return []
      const before = to.heard.find((one) => sameLink(one, link))
      // Der Stand kann dem letzten Ereignis voraus sein: Was schon gehört wird, wartet darauf.
      if (!before && link.state !== undefined && (link.kind === 'pull-request' || link.state === 'gone')) return []
      // Ein eben entferntes Ziel hat keine Adresse mehr; sein letztes Ereignis kommt noch.
      if (before && link.state === 'gone') return [before]
      const events = eventsOf(link, to.only, now)
      return events.length ? [{ kind: link.kind, id: link.id, since: before?.since ?? now.now, events }] : []
    })
  ]
}

/** Die Abos nach dem heutigen Stand der Verknüpfungen; ohne Änderung dasselbe Objekt. */
export function relinked(events: EventWakes, read: LinksRead, now: Now): EventWakes {
  const own = events.items.flatMap(({ to }) => ('links' in to && to.links !== 'all' ? [to.links] : []))
  const items = events.items.flatMap((item): Subscription[] => {
    const { to } = item
    if (!('links' in to)) return [item]
    const heard = heardNow(to, own, read, now)
    return heard.length || to.links === 'all' ? [{ ...item, to: { ...to, heard } }] : []
  })
  const linked = (key: string): boolean =>
    read.links.some((one) => linkKey(one) === key) || read.unread.some((kind) => key.startsWith(`${kind} `))
  const news = events.news.filter(({ links }) => !links || links.some(linked))
  const same = JSON.stringify([items, news]) === JSON.stringify([events.items, events.news])
  return same ? events : { ...events, items, news }
}

export const hearsLinks = (events: EventWakes | undefined): boolean =>
  !!events && (events.items.some(({ to }) => 'links' in to) || events.news.some(({ links }) => links))

/** Ob dieses Ziel mit dem Ereignis erledigt ist; danach kommt von ihm nichts mehr. */
function endsWith({ kind, id, events }: HeardLink, { name, payload }: CoreEvent): boolean {
  const { number, branch, change, checkout } = asObject(payload)
  if (kind === 'pull-request') return (name === MERGED || name === CLOSED) && number === id
  if (kind === 'branch') return name === BRANCH_PUSHED && change === 'deleted' && branch === id
  return name === REMOVED && events.some(({ where }) => where['checkout'] === checkout)
}

/** Die Abos nach diesem Ereignis: Ein erledigtes Ziel hört keines mehr, auch wenn die Verknüpfung bleibt. */
export function withoutDone(items: readonly Subscription[], event: CoreEvent): Subscription[] {
  return items.flatMap((item): Subscription[] => {
    const { to } = item
    if (!('links' in to)) return [item]
    const done = to.heard.filter((one) => endsWith(one, event))
    if (!done.length) return [item]
    const heard = to.heard.filter((one) => !done.includes(one))
    const over = [...to.over, ...done.map(linkKey)]
    return heard.length || to.links === 'all' ? [{ ...item, to: { ...to, heard, over } }] : []
  })
}
