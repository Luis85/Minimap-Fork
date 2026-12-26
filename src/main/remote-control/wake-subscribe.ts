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
  PERMISSION_WAIT_MS,
  type SubscribeRefusal
} from '../../shared/agent-api/operations/wake-your-own-chat'
import type { AbsolutePath, SessionId } from '../../shared/brands'
import { chatName } from '../../shared/sessions/native-name'
import { filterFits } from '../../shared/contract/events/fits-where'
import type { WhereData } from '../../shared/contract/events/where'
import { isCoreName } from '../../shared/workflows/trigger-events'
import type { EventWakes, SubscribedTo } from '../ports/chat-wakes'
import type { NativeSessions } from '../sessions'
import type { NativeItem, RemoteSources } from './sources'
import { markOf, withinProject } from './wake-file'
import type { Wakes } from './wakes'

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
  once?: boolean | undefined
  days?: number | undefined
}
type Missing = { reason: 'no-own-chat' | 'unavailable' }
/** Ein Chat, den es gibt, mit seinem Stand. */
type Found = { item: NativeItem; wakes: Wakes }
/** Warum die Erlaubnis fehlt. */
type Denied = Extract<SubscribeRefusal & ScheduleRefusal, 'declined' | 'pending' | 'not-allowed' | 'unavailable'>
type Listed = { subscription: string; once: boolean; until: string } & (
  | { event: string; where?: WhereData }
  | { file: string }
)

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
  'file' in to ? 'file ' + to.file : JSON.stringify([to.event, Object.entries(to.where ?? {}).sort()])
const shown = (to: SubscribedTo) =>
  'file' in to ? { file: to.file } : { event: to.event, ...(to.where && { where: to.where }) }
/** Was in der Rückfrage steht: das erste Abo, wie der Agent es nannte. */
const asked = (to: SubscribedTo): string =>
  'file' in to ? to.file : [to.event, to.where && JSON.stringify(to.where)].filter(Boolean).join(' ')

export function agentWakes(
  sessions: NativeSessions,
  { files, clock, events, log }: Pick<RemoteSources, 'files' | 'clock' | 'events' | 'log'>,
  /** Das Wecken der laufenden Freigabe; ohne sie nichts. */
  running: () => Wakes | undefined
): AgentWakes {
  /** Offene Rückfragen je Chat; eine beantwortete bleibt nicht stehen. */
  const asking = new Map<SessionId, Promise<'approved' | Denied>>()
  /** In welchem Auftrag der Mensch ablehnte: Darin fragt der Agent nicht noch einmal. */
  const declined = new Map<SessionId, string>()

  function chatOf({ environment, session }: OwnChat): { item: NativeItem; wakes: Wakes } | Missing {
    const found = sessions.find(environment, session)
    if ('reason' in found) return { reason: 'no-own-chat' }
    const wakes = running()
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
  }: SubscribeOrder): Promise<SubscribedTo | SubscribeRefusal> {
    if ((event === undefined) === (file === undefined)) return 'unknown-event'
    if (event !== undefined) {
      if (!isCoreName(event) || !events?.accepts(event)) return 'unknown-event'
      return filterFits(event, where) ? { event, ...(where && { where }) } : 'invalid-filter'
    }
    const path = withinProject(environment, file ?? '')
    const seen = path && (await markOf(files, environment, path))
    if (where) return 'invalid-filter'
    return path && seen ? { file: path, seen } : 'no-file'
  }

  async function ask(item: NativeItem, subject: string): Promise<'approved' | Denied> {
    const { snapshot } = item
    const { sessionId } = snapshot
    if (snapshot.phase !== 'active') return 'unavailable'
    if (declined.get(sessionId) === snapshot.runId) return 'declined'
    const answer = await item.ask('events', subject)
    if (answer === 'declined') declined.set(sessionId, snapshot.runId)
    if (answer !== 'approved') return answer === 'declined' ? 'declined' : 'pending'
    const wakes = running()
    if (!wakes) return 'unavailable'
    const saved = wakes.setEvents(item, { ...eventsOf({ item, wakes }), allowed: true })
    return 'value' in saved ? 'approved' : 'unavailable'
  }
  /** Fragt einmal je Chat; ein zweiter Aufruf wartet auf dieselbe Antwort. */
  async function permission(item: NativeItem, wakes: Wakes, subject: string): Promise<'approved' | Denied> {
    const { sessionId } = item.snapshot
    const kept = wakes.store.of(sessionId)?.events
    if (kept) return kept.allowed ? 'approved' : 'not-allowed'
    let open = asking.get(sessionId)
    if (!open) {
      open = ask(item, subject)
        .catch((error: unknown): Denied => {
          log.error('remote-control.agent-wakes', error)
          return 'unavailable'
        })
        .finally(() => asking.delete(sessionId))
      asking.set(sessionId, open)
    }
    return (await Promise.race([open, clock.wait(PERMISSION_WAIT_MS)])) ?? 'pending'
  }

  /** Der Chat mit seinem Stand, sobald der Mensch zugestimmt hat. */
  async function allowed(
    order: OwnChat,
    { item, wakes }: Found,
    subject: string
  ): Promise<(Found & { kept: EventWakes }) | { reason: Denied | Missing['reason'] }> {
    const answer = await permission(item, wakes, subject)
    if (answer !== 'approved') return { reason: answer }
    // Während der Rückfrage kann die Freigabe geendet haben oder die Erlaubnis wieder weg sein.
    const now = chatOf(order)
    if ('reason' in now) return now
    const kept = eventsOf(now)
    return kept.allowed ? { ...now, kept } : { reason: 'not-allowed' as const }
  }

  return {
    async subscribe(order) {
      const chat = chatOf(order)
      if ('reason' in chat) return chat
      const to = await targetOf(order)
      if (typeof to === 'string') return { reason: to }
      const now = await allowed(order, chat, asked(to))
      if ('reason' in now) return now
      const { kept } = now
      const same = kept.items.find((one) => keyOf(one.to) === keyOf(to))
      if (!same && kept.items.length >= MOST_SUBSCRIPTIONS) return { reason: 'too-many-subscriptions' }
      const since = clock.now()
      const until = since + (order.days ?? MOST_DAYS) * DAY_MS
      const renewed = {
        id: same?.id ?? randomUUID(),
        to: same?.to ?? to,
        once: !!order.once,
        since: same?.since ?? since,
        until
      }
      const items = same ? kept.items.map((one) => (one === same ? renewed : one)) : [...kept.items, renewed]
      const saved = now.wakes.setEvents(now.item, { ...kept, items })
      return 'value' in saved ? { value: { subscription: renewed.id, until: iso(until) } } : { reason: 'unavailable' }
    },
    list(order) {
      const chat = chatOf(order)
      if ('reason' in chat) return chat
      const { allowed, items } = eventsOf(chat)
      const subscriptions = items.map(({ id, to, once, until }) => ({
        subscription: id,
        ...shown(to),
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
      const now = await allowed(order, chat, `${minutes} min: ${line}`)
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
