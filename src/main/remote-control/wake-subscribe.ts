/**
 * Die Abos, die ein Agent für seinen eigenen Chat anlegt, ansieht und beendet (remote-control/138). Der Mensch stimmt je Chat
 * einmal zu; hat er es entzogen, erlaubt nur er es wieder. Gehört und geweckt wird in `wakes.ts`, solange die Freigabe läuft.
 */
import { randomUUID } from 'node:crypto'
import {
  MOST_DAYS,
  MOST_SUBSCRIPTIONS,
  PERMISSION_WAIT_MS,
  type SubscribeRefusal
} from '../../shared/agent-api/operations/wake-your-own-chat'
import type { AbsolutePath, SessionId } from '../../shared/brands'
import { filterFits } from '../../shared/contract/events/fits-where'
import type { WhereData } from '../../shared/contract/events/where'
import { isCoreName } from '../../shared/workflows/trigger-events'
import type { EventWakes, SubscribedTo } from '../ports/chat-wakes'
import type { NativeSessions } from '../sessions'
import type { NativeItem, RemoteSources } from './sources'
import { markOf, withinProject } from './wake-file'
import type { Wakes } from './wakes'

const DAY_MS = 24 * 60 * 60_000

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
  const asking = new Map<SessionId, Promise<'approved' | SubscribeRefusal>>()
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

  async function ask(item: NativeItem, subject: string): Promise<'approved' | SubscribeRefusal> {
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
  async function permission(item: NativeItem, wakes: Wakes, to: SubscribedTo): Promise<'approved' | SubscribeRefusal> {
    const { sessionId } = item.snapshot
    const kept = wakes.store.of(sessionId)?.events
    if (kept) return kept.allowed ? 'approved' : 'not-allowed'
    let open = asking.get(sessionId)
    if (!open) {
      open = ask(item, asked(to))
        .catch((error: unknown): SubscribeRefusal => {
          log.error('remote-control.agent-wakes', error)
          return 'unavailable'
        })
        .finally(() => asking.delete(sessionId))
      asking.set(sessionId, open)
    }
    return (await Promise.race([open, clock.wait(PERMISSION_WAIT_MS)])) ?? 'pending'
  }

  return {
    async subscribe(order) {
      const chat = chatOf(order)
      if ('reason' in chat) return chat
      const to = await targetOf(order)
      if (typeof to === 'string') return { reason: to }
      const answer = await permission(chat.item, chat.wakes, to)
      if (answer !== 'approved') return { reason: answer }
      // Während der Rückfrage kann die Freigabe geendet haben oder die Erlaubnis wieder weg sein.
      const now = chatOf(order)
      if ('reason' in now) return now
      const kept = eventsOf(now)
      if (!kept.allowed) return { reason: 'not-allowed' }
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
    }
  }
}
