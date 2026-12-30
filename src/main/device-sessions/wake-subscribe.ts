/**
 * Die Abos (remote-control/138) und die Wiedervorlage (139), die ein Agent für seinen eigenen Chat anlegt, ansieht und
 * beendet. Der Mensch stimmt je Chat einmal für beides zu; hat er es entzogen, erlaubt nur er es wieder. Gehört und
 * geweckt wird in `wakes.ts`, solange die Freigabe läuft.
 */
import { randomUUID } from 'node:crypto'
import {
  LATEST_MINUTES,
  SOONEST_MINUTES,
  type ScheduleRefusal
} from '../../shared/agent-api/operations/schedule-your-own-chat'
import {
  MOST_DAYS,
  MOST_SUBSCRIPTIONS,
  type SubscribeRefusal
} from '../../shared/agent-api/operations/wake-your-own-chat'
import type { AbsolutePath, SessionId } from '../../shared/brands'
import { processLanguage } from '../../shared/i18n/current'
import { linksQuestion, scheduleQuestion, subscribeQuestion } from '../../shared/remote/event-line'
import { chatName } from '../../shared/sessions/native-name'
import { filterFits } from '../../shared/contract/events/fits-where'
import type { WhereData } from '../../shared/contract/events/where'
import { hearsOutsiders, heardFrom, missingFilter } from '../../shared/workflows/required-filter'
import { isCoreName } from '../../shared/workflows/trigger-events'
import { linkKey, sameLink, type LinkRef } from '../../shared/sessions/chat-links'
import type { EventWakes, LinksHeard, SubscribedTo, Subscription } from '../ports/chat-wakes'
import type { NativeSessions } from '../sessions'
import { askOnce } from './ask-once'
import { normal } from './chat-links'
import type { NativeItem, RemoteSources } from './sources'
import { markOf, withinProject } from './wake-file'
import { fitsLinks, relinked, type LinksRead } from './wake-links'
import { shownTarget, type Wakes } from './wakes'

const MINUTE_MS = 60_000
const DAY_MS = 24 * 60 * MINUTE_MS

interface OwnChat {
  environment: AbsolutePath
  /** Der Chat, dessen Agent fragt; er steht im Token, nie in der Eingabe. */
  session: SessionId
}
interface SubscribeOrder extends OwnChat {
  event?: string | undefined
  where?: WhereData | undefined
  file?: string | undefined
  links?: 'all' | LinkRef | undefined
  only?: string[] | undefined
  once?: boolean | undefined
  days?: number | undefined
}
type Missing = { reason: 'no-own-chat' | 'unavailable' }
/** Ein Chat, den es gibt, mit seinem Stand. */
type Found = { item: NativeItem; wakes: Wakes }
/** Was der Mensch liest; `outsiders`: Es geht auch um Kommentare Fremder (236). */
interface Question {
  subject: string
  outsiders?: boolean
}
/** Worauf ein Abo hören soll; bei Verknüpfungen mit dem, was sie jetzt sind und was davon es hörte. */
interface Wanted {
  to: SubscribedTo
  read?: LinksRead
  heard: LinksHeard['heard']
}
/** Warum die Erlaubnis fehlt. */
type Denied = Extract<SubscribeRefusal & ScheduleRefusal, 'declined' | 'pending' | 'not-allowed' | 'unavailable'>
type Listed = { subscription: string; once: boolean; until: string } & ReturnType<typeof shownTarget>

export interface AgentWakes {
  subscribe(
    order: SubscribeOrder
  ): Promise<{ value: { subscription: string; until: string } } | { reason: SubscribeRefusal }>
  list(chat: OwnChat): { value: { allowed: boolean; subscriptions: Listed[] } } | Missing
  /** Ohne `subscription` alle. */
  unsubscribe(chat: OwnChat & { subscription?: string | undefined }): { value: { ended: number } } | Missing
  schedule(
    order: OwnChat & { minutes: number; reason: string }
  ): Promise<{ value: { at: string } } | { reason: ScheduleRefusal }>
  scheduled(chat: OwnChat): { value: { allowed: boolean; scheduled?: { at: string; reason: string } } } | Missing
  unschedule(chat: OwnChat): { value: { ended: boolean } } | Missing
}

const iso = (time: number): string => new Date(time).toISOString()
/** Woran sich zwei Abos auf dasselbe erkennen. */
const keyOf = (to: SubscribedTo): string =>
  'file' in to
    ? 'file ' + to.file
    : 'links' in to
      ? 'links ' + (to.links === 'all' ? to.links : linkKey(to.links))
      : JSON.stringify([to.event, Object.entries(to.where ?? {}).sort()])

/** Dasselbe Ziel erneuert: Bei Verknüpfungen gilt die neue Auswahl, und was sie schon hörten, bleibt ab damals. */
const renew = (before: SubscribedTo | undefined, to: SubscribedTo): SubscribedTo =>
  before && 'links' in before && 'links' in to ? { ...to, heard: before.heard } : (before ?? to)

const questionFor = ({ to, heard }: Wanted): Question =>
  'links' in to
    ? { subject: linksQuestion(to.links, heard, processLanguage()) }
    : {
        subject: subscribeQuestion('file' in to ? { file: to.file } : to, processLanguage()),
        outsiders: 'event' in to && hearsOutsiders(to)
      }

/** Das Abo, wie es ab jetzt gilt: ein neues, oder dasselbe Ziel erneuert. */
function renewed(same: Subscription | undefined, to: SubscribedTo, order: SubscribeOrder, now: number): Subscription {
  const until = now + (order.days ?? MOST_DAYS) * DAY_MS
  const once = !!order.once
  return same ? { ...same, to: renew(same.to, to), once, until } : { id: randomUUID(), to, once, since: now, until }
}

/** Das Wecken der laufenden Freigabe, wenn sie dieses Projekt zeigt; ohne sie weckt niemand. */
export type WakesOf = (root: string) => Wakes | undefined

export function agentWakes(
  sessions: NativeSessions,
  { files, clock, events, log }: Pick<RemoteSources, 'files' | 'clock' | 'events' | 'log'>,
  wakesOf: WakesOf
): AgentWakes {
  const ask = askOnce('events', { clock, log })

  function chatOf({ environment, session }: OwnChat): { item: NativeItem; wakes: Wakes } | Missing {
    const found = sessions.find(environment, session)
    if ('reason' in found) return { reason: 'no-own-chat' }
    const wakes = wakesOf(environment)
    return wakes ? { item: found.value, wakes } : { reason: 'unavailable' }
  }
  const eventsOf = ({ item, wakes }: { item: NativeItem; wakes: Wakes }): EventWakes => {
    const kept = wakes.store.of(item.snapshot.sessionId)?.events
    const none = { environment: item.entry.environment, allowed: false, items: [], news: [], woken: [] }
    return kept ? { ...kept, items: kept.items.filter(({ until }) => until > clock.now()) } : none
  }

  async function targetOf({
    event,
    where,
    file,
    environment
  }: SubscribeOrder): Promise<Exclude<SubscribedTo, LinksHeard> | SubscribeRefusal> {
    if ((event === undefined) === (file === undefined)) return 'unknown-event'
    if (event !== undefined) {
      if (!isCoreName(event) || !events?.accepts(event)) return 'unknown-event'
      if (!filterFits(event, where)) return 'invalid-filter'
      const heard = heardFrom(event, where)
      return missingFilter(event, where) ?? { event, ...(heard && { where: heard }) }
    }
    const path = withinProject(environment, file ?? '')
    const seen = path && (await markOf(files, environment, path))
    if (where) return 'invalid-filter'
    return path && seen ? { file: path, seen } : 'no-file'
  }

  /** Ein Abo auf Verknüpfungen mit dem, was sie jetzt sind; `heard` füllt erst `relinked`. */
  async function linksOf(
    { links = 'all', only, event, where, file, environment }: SubscribeOrder,
    { item, wakes }: Found
  ): Promise<{ to: LinksHeard; read: LinksRead } | SubscribeRefusal> {
    if (event !== undefined || file !== undefined) return 'unknown-event'
    const chosen = links === 'all' ? links : normal(links, environment)
    if (where || (only && !fitsLinks(chosen, only))) return 'invalid-filter'
    const read = await wakes.linksOf(item)
    if (!read || (chosen !== 'all' && read.unread.includes(chosen.kind))) return 'unavailable'
    if (chosen !== 'all' && !read.links.some((one) => sameLink(one, chosen))) return 'not-linked'
    return { to: { links: chosen, ...(only && { only }), heard: [], over: [] }, read }
  }
  /** Was dieses Abo hörte, begänne es jetzt. */
  const hearing = (to: LinksHeard, read: LinksRead, { item, wakes }: Found) => {
    const alone: Subscription = { id: '', to, once: false, since: 0, until: 0 }
    const probe = { ...eventsOf({ item, wakes }), items: [alone], news: [] }
    const [found] = relinked(probe, read, { accepts: wakes.accepts, now: clock.now() }).items
    return found && 'links' in found.to ? found.to.heard : []
  }

  async function wantedBy(order: SubscribeOrder, chat: Found): Promise<Wanted | { reason: SubscribeRefusal }> {
    if (!order.links) {
      if (order.only) return { reason: 'invalid-filter' }
      const to = await targetOf(order)
      return typeof to === 'string' ? { reason: to } : { to, heard: [] }
    }
    const linked = await linksOf(order, chat)
    if (typeof linked === 'string') return { reason: linked }
    const heard = hearing(linked.to, linked.read, chat)
    if (linked.to.links !== 'all' && !heard.length) return { reason: 'nothing-to-hear' }
    return { ...linked, heard }
  }

  /**
   * Fragt einmal je Chat; ein zweiter Aufruf wartet auf dieselbe Antwort. Kommentare Fremder deckt das erste Ja nur, wenn
   * die Frage sie nannte, sonst fragt es dafür noch einmal.
   */
  async function permission(
    item: NativeItem,
    wakes: Wakes,
    { subject, outsiders }: Question
  ): Promise<'approved' | Denied> {
    const kept = wakes.store.of(item.snapshot.sessionId)?.events
    if (kept && !kept.allowed) return 'not-allowed'
    if (kept && (!outsiders || kept.outsiders)) return 'approved'
    return ask(item, subject, (by) => {
      const now = wakesOf(item.entry.environment)
      return (
        !!now &&
        'value' in
          now.setEvents(item, { ...eventsOf({ item, wakes: now }), allowed: true, by, ...(outsiders && { outsiders }) })
      )
    })
  }

  /** Der Chat mit seinem Stand, sobald der Mensch zugestimmt hat. */
  async function allowed(
    order: OwnChat,
    { item, wakes }: Found,
    question: Question
  ): Promise<(Found & { kept: EventWakes }) | { reason: Denied | Missing['reason'] }> {
    const answer = await permission(item, wakes, question)
    if (answer !== 'approved') return { reason: answer }
    // Während der Rückfrage kann die Freigabe geendet haben oder die Erlaubnis wieder weg sein.
    const now = chatOf(order)
    if ('reason' in now) return now
    const kept = eventsOf(now)
    if (!kept.allowed) return { reason: 'not-allowed' }
    // Der Mensch sagte eben Ja zu einer anderen Frage, die noch offen war.
    return question.outsiders && !kept.outsiders ? { reason: 'pending' } : { ...now, kept }
  }

  return {
    async subscribe(order) {
      const chat = chatOf(order)
      if ('reason' in chat) return chat
      const wanted = await wantedBy(order, chat)
      if ('reason' in wanted) return wanted
      const now = await allowed(order, chat, questionFor(wanted))
      if ('reason' in now) return now
      const { kept } = now
      const { to, read } = wanted
      const same = kept.items.find((one) => keyOf(one.to) === keyOf(to))
      if (!same && kept.items.length >= MOST_SUBSCRIPTIONS) return { reason: 'too-many-subscriptions' }
      const since = clock.now()
      const next = renewed(same, to, order, since)
      const items = same ? kept.items.map((one) => (one === same ? next : one)) : [...kept.items, next]
      const events = { ...kept, items }
      // Der Stand vor der Frage genügt: Vor jeder Weckung und gleich nach dem Speichern liest `wakes.ts` ihn neu.
      const heard = read ? relinked(events, read, { accepts: now.wakes.accepts, now: since }) : events
      const saved = now.wakes.setEvents(now.item, heard)
      return 'value' in saved ? { value: { subscription: next.id, until: iso(next.until) } } : { reason: 'unavailable' }
    },
    list(order) {
      const chat = chatOf(order)
      if ('reason' in chat) return chat
      const { allowed, items } = eventsOf(chat)
      const subscriptions = items.map(({ id, to, once, until }) => ({
        subscription: id,
        ...shownTarget(to),
        once,
        until: iso(until)
      }))
      return { value: { allowed, subscriptions } }
    },
    unsubscribe({ subscription, ...order }) {
      const chat = chatOf(order)
      if ('reason' in chat) return chat
      const before = eventsOf(chat)
      const kept = (id: string): boolean => subscription !== undefined && id !== subscription
      const items = before.items.filter(({ id }) => kept(id))
      const ended = before.items.length - items.length
      if (!ended) return { value: { ended } }
      const news = before.news.filter((one) => kept(one.subscription))
      const saved = chat.wakes.setEvents(chat.item, { ...before, items, news })
      return 'value' in saved ? { value: { ended } } : { reason: 'unavailable' }
    },
    async schedule({ minutes, reason, ...order }) {
      const chat = chatOf(order)
      if ('reason' in chat) return chat
      if (minutes < SOONEST_MINUTES) return { reason: 'too-soon' }
      if (minutes > LATEST_MINUTES) return { reason: 'too-late' }
      if (eventsOf(chat).again) return { reason: 'already-scheduled' }
      const line = chatName(reason)
      const now = await allowed(order, chat, { subject: scheduleQuestion(minutes, line, processLanguage()) })
      if ('reason' in now) return now
      const { kept } = now
      if (kept.again) return { reason: 'already-scheduled' }
      const at = clock.now() + minutes * MINUTE_MS
      const saved = now.wakes.setEvents(now.item, { ...kept, again: { id: randomUUID(), at, reason: line } })
      return 'value' in saved ? { value: { at: iso(at) } } : { reason: 'unavailable' }
    },
    scheduled(order) {
      const chat = chatOf(order)
      if ('reason' in chat) return chat
      const { allowed: may, again } = eventsOf(chat)
      return { value: { allowed: may, ...(again && { scheduled: { at: iso(again.at), reason: again.reason } }) } }
    },
    unschedule(order) {
      const chat = chatOf(order)
      if ('reason' in chat) return chat
      const { again, ...kept } = eventsOf(chat)
      if (!again) return { value: { ended: false } }
      const saved = chat.wakes.setEvents(chat.item, kept)
      return 'value' in saved ? { value: { ended: true } } : { reason: 'unavailable' }
    }
  }
}
