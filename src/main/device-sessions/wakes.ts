/**
 * Weckt Chats (remote-control/124, 138, 139): Ändert sich die Datei, die ein Mensch für den Chat gewählt hat, geht dessen
 * fester Text als Auftrag ab; tritt ein, was der Agent abonniert hat, eine Nachricht, die alles Neue nennt. Nach Zeit weckt
 * eine tägliche Uhrzeit des Menschen und eine Wiedervorlage des Agenten. Alles wartet, bis der Chat frei ist, und geht dann
 * zusammen. Es gilt, solange die Freigabe läuft; was sich dazwischen änderte, fällt beim nächsten Beginn auf, weil der
 * gemeldete Stand gespeichert ist.
 *
 * Was der Chat selbst auslöst, weckt ihn nicht (`wake-file.ts`, `wake-own.ts`); was so nicht auffällt, begrenzen die Grenzen
 * in `wake-limits.ts`.
 */
import { randomUUID } from 'node:crypto'
import type { RemoteAction, RemoteReceipt, RemoteView } from '../../shared/remote'
import type { WokenBy } from '../../shared/sessions/woken-by'
import type { ChatWake, ChatWakes, DailyWake, EventWakes, FileWake, SubscribedTo } from '../ports/chat-wakes'
import type { Disposable } from '../ports/disposable'
import { mayOrder } from './order-right'
import { listens } from './resting'
import type { NativeItem, RemoteSources } from './sources'
import type { StartWaiting } from './waiting-messages'
import { followEvents } from './wake-events'
import { followFile, markOf, withinProject } from './wake-file'
import { hearsLinks, relinked, type LinksRead } from './wake-links'
import { dayOver, eventsHalt, fileHalt, nextAt } from './wake-limits'
import { marked, messageFor, type Due } from './wake-message'
import { alarm, nextDaily, ripened } from './wake-time'

/** So lange muss Ruhe sein: Mehrere Änderungen kurz nacheinander ergeben eine Nachricht. */
export const QUIET_MS = 2_000
/** So oft sieht es nach, womit der Chat verknüpft ist: Was jemand am Rechner verknüpft, meldet niemand. */
export const LINKS_MS = 60_000

type Order = Extract<RemoteAction, { decision: 'wake' }>
type DailyOrder = Extract<RemoteAction, { decision: 'daily' }>
type EventsOrder = Extract<RemoteAction, { decision: 'events' }>

interface WakeParts {
  store: ChatWakes
  sources: Pick<RemoteSources, 'files' | 'watcher' | 'log' | 'clock' | 'devices' | 'promptText' | 'events'>
  /** Die nativen Chats der offenen Projekte unter ihrer Kennung. */
  find(session: string): NativeItem | undefined
  /** Übergibt den Text wie eine wartende Nachricht (64). */
  starter(
    item: NativeItem,
    prompt: string,
    woken: WokenBy[],
    may: { approves(): boolean; wanted(): boolean }
  ): StartWaiting
  /** Ob dieses Gerät jetzt noch das Recht für Freigaben hat. */
  controls(device: string): boolean
  /** Ob dieses Gerät noch gekoppelt ist. */
  paired(device: string): boolean
  /** Es warten noch Nachrichten eines Menschen; sie gehen vor. */
  waits(item: NativeItem): boolean
  /** Ob die Freigabe noch läuft. */
  current(): boolean
  /** Womit der Chat verknüpft ist (239); nichts, wenn es nicht zu lesen ist. */
  linksOf(item: NativeItem): Promise<LinksRead | undefined>
  onLinked(listener: (session: string) => void): Disposable
}

interface Followed extends Disposable {
  item: NativeItem
  /** Woran es hört; ändert es sich, folgt es neu. */
  targets: string
  /** Sieht nach, ob es etwas zu melden gibt oder wann. */
  look(): void
}

/** Worauf ein Abo hört, für Agent und Handy; bei Verknüpfungen auch, welche es gerade sind. */
export function shownTarget(to: SubscribedTo) {
  if ('file' in to) return { file: to.file }
  if ('event' in to) return { event: to.event, ...(to.where && { where: to.where }) }
  const hears = to.heard.map(({ kind, id }) => ({ kind, id }))
  return { links: to.links, ...(to.only && { only: to.only }), hears }
}

const targetsOf = ({ file, events }: ChatWake): string =>
  JSON.stringify([
    file?.file,
    events?.items.flatMap(({ id, to }) => ('file' in to ? [id] : [])),
    !!events?.items.length
  ])

/** Der Stand, nachdem die Weckung hinausging, oder ohne sie, wenn sie scheiterte. */
function settled({ file, daily, events }: ChatWake, id: string, arrived: boolean): ChatWake {
  const { sent, ...ownFile } = file ?? {}
  const { sent: told, ...ownEvents } = events ?? {}
  const { sent: rung, ...ownDaily } = daily ?? {}
  const seen = arrived && sent?.id === id ? { seen: sent.content } : {}
  const reported = new Set(arrived && told?.id === id ? told.news : [])
  return {
    ...(file && {
      file: { ...(ownFile as FileWake), ...seen, ids: arrived ? file.ids : file.ids.filter((one) => one !== id) }
    }),
    ...(daily && {
      daily: {
        ...(ownDaily as DailyWake),
        ...(arrived && rung?.id === id && { since: rung.at }),
        woken: arrived ? daily.woken : daily.woken.filter((one) => one.id !== id)
      }
    }),
    ...(events && {
      events: {
        ...(ownEvents as EventWakes),
        news: events.news.filter((one) => !reported.has(one.id)),
        woken: arrived ? events.woken : events.woken.filter((one) => one.id !== id)
      }
    })
  }
}

/** Ob seit dem Vormerken nichts davon zurückgenommen oder ersetzt ist: Bis zur Übergabe vergeht Zeit. */
const stillWanted = (wake: ChatWake | undefined, { content, news, daily }: Due, id: string): boolean =>
  (!content || wake?.file?.sent?.id === id) &&
  (!daily || wake?.daily?.sent?.id === id) &&
  (!news || (!!wake?.events?.allowed && wake.events.sent?.id === id))

export function chatWakes(parts: WakeParts) {
  const { store, sources, starter, waits, current, linksOf, onLinked, controls, paired } = parts
  const { now } = sources.clock
  const followed = new Map<string, Followed>()
  const listeners = new Set<() => void>()
  const changed = (): void => listeners.forEach((listener) => listener())
  const accepts = (event: string): boolean => !!sources.events?.accepts(event)
  /** Wer am Rechner zustimmte, durfte es. */
  const approves = (one: { by?: string | undefined } | undefined): boolean => one?.by === undefined || controls(one.by)
  /** Was ein Gerät wecken lässt, das im Chat selbst nichts mehr auslösen dürfte (`order-right.ts`), auch weil es entfernt ist. */
  function barred(item: NativeItem, one: { by?: string | undefined } | undefined): 'right' | undefined {
    const known = one?.by === undefined || paired(one.by)
    return known && mayOrder(item, () => approves(one)) ? undefined : 'right'
  }
  const linked = onLinked((session) => followed.get(session)?.look())
  // Was wegen eines fehlenden Rechts anhielt, geht weiter, sobald es wieder da ist.
  const allowedAgain = sources.devices?.onChange(() => followed.forEach((one) => one.look()))

  function follow(session: string, item: NativeItem, begun: ChatWake): Followed {
    const { environment } = item.entry
    let timer: ReturnType<typeof setTimeout> | undefined
    let disposed = false
    let sending = false

    async function run(work: () => Promise<void>): Promise<void> {
      await work().catch((error: unknown) => sources.log.error('remote-control.wake', error))
    }
    function look(): void {
      if (disposed) return
      clearTimeout(timer)
      timer = setTimeout(() => void run(check), QUIET_MS)
    }
    /** Sieht wieder nach, wenn es Zeit ist, auch wenn bis dahin nichts geschieht. */
    const later = alarm(now, look)
    const events = followEvents({
      item,
      sources,
      read: () => store.of(session)?.events,
      update(change) {
        const wake = store.of(session)
        if (wake?.events) store.save(session, { ...wake, events: change(wake.events) })
      },
      look
    })
    let relinking = Promise.resolve()
    /** Gleicht die Abos mit den Verknüpfungen ab, nacheinander: Ein älteres Lesen überholt kein jüngeres. */
    function relink(): Promise<void> {
      relinking = relinking.then(async () => {
        if (disposed || !hearsLinks(store.of(session)?.events)) return
        const read = await linksOf(item)
        const wake = store.of(session)
        if (disposed || !read || !wake?.events) return
        const next = relinked(wake.events, read, { accepts, now: now() })
        if (next !== wake.events && store.save(session, { ...wake, events: next })) changed()
      })
      return relinking
    }
    const linking = setInterval(() => void run(relink), LINKS_MS)
    /** Diesen Inhalt schrieb der Chat selbst: Er gilt als gemeldet. */
    async function keepOwn(): Promise<void> {
      const { file } = store.of(session) ?? {}
      const content = file && (await markOf(sources.files, environment, file.file))
      const wake = store.of(session)
      if (!disposed && wake?.file && content !== undefined && content !== wake.file.seen)
        store.save(session, { ...wake, file: { ...wake.file, seen: content } })
    }
    /** Die Neuigkeiten und die tägliche Uhrzeit, wenn sie jetzt gehen dürfen; sonst stellt es den Wecker. */
    function dueNow(wake: ChatWake): Omit<Due, 'content'> {
      const { daily, events: own } = wake
      const next = own?.news.length && !barred(item, own) ? nextAt(own) : Infinity
      const rings = daily && !barred(item, daily) ? nextDaily(daily) : Infinity
      const halted = eventsHalt(item, wake, now())
      const waiting = [next, rings].some((time) => time <= now())
      const times = [next, rings, own?.again?.at ?? Infinity].filter((time) => time > now())
      later.at(Math.min(...times, halted === 'day' && waiting ? dayOver(wake) : Infinity))
      return halted ? {} : { news: next <= now() ? own?.news : undefined, daily: rings <= now() }
    }
    function ripen(): void {
      const wake = store.of(session)
      const ripe = wake && ripened(wake, now(), sources.promptText)
      if (ripe && ripe !== wake) store.save(session, ripe)
    }
    /** Was jetzt zu melden ist; `content`: der Inhalt der Datei `file`, wie er eben gelesen wurde. */
    function dueOf(wake: ChatWake, file: string | undefined, content: string | undefined): Due {
      const fresh = content !== undefined && wake.file?.file === file && content !== wake.file?.seen
      const wakesNow = fresh && !barred(item, wake.file) && !fileHalt(item, wake)
      return { content: wakesNow ? content : undefined, ...dueNow(wake) }
    }
    async function check(): Promise<void> {
      if (sending || !current()) return
      prune(session)
      const { file } = store.of(session) ?? {}
      const content = file && (await markOf(sources.files, environment, file.file))
      await events.readFiles()
      await relink()
      if (!disposed) ripen()
      const wake = store.of(session)
      if (disposed || !wake) return
      const due = dueOf(wake, file?.file, content)
      // Nach dem Lauf, nach einer Nachricht oder beim nächsten Anlass sieht `look` wieder nach.
      if ((!due.content && !due.news && !due.daily) || item.snapshot.phase === 'active' || waits(item)) return changed()
      sending = true
      await wakeUp(wake, due).finally(() => (sending = false))
      changed()
    }
    async function wakeUp(wake: ChatWake, due: Due): Promise<void> {
      const id = randomUUID()
      const at = now()
      // Lässt es sich nicht speichern, ginge dieselbe Weckung nach einem Neustart noch einmal ab.
      if (!store.save(session, marked(wake, due, { id, at }))) return
      const { prompt, woken } = messageFor(wake, due, sources.promptText)
      const reasons = [due.content && wake.file, due.news && wake.events, due.daily && wake.daily]
      const may = {
        approves: () => reasons.every((one) => !one || approves(one)),
        wanted: () => stillWanted(store.of(session), due, id) && reasons.every((one) => !one || !barred(item, one))
      }
      const outcome = await starter(item, prompt, woken, may)(id, undefined).catch(() => 'unclear' as const)
      const dropped = outcome !== 'sent' && !may.wanted()
      const after = store.of(session)
      // Ob sie ankam, ist bei `unclear` offen: Dann geht sie wie jede Nachricht nicht von selbst noch einmal ab.
      if (after) store.save(session, settled(after, id, outcome === 'sent' || outcome === 'unclear'))
      if (outcome === 'early' || outcome === 'occupied' || dropped) look()
    }

    const watch =
      begun.file && followFile(item, begun.file.file, sources.watcher, { changed: look, own: () => void run(keepOwn) })
    const listening = item.subscribe(
      (event) => {
        if (event.kind === 'tool') {
          watch?.note(event.tool)
          events.note(event.tool)
        } else if (item.snapshot.phase !== 'active') look()
      },
      () => look()
    )
    look()
    return {
      item,
      targets: targetsOf(begun),
      look,
      dispose() {
        disposed = true
        clearTimeout(timer)
        clearInterval(linking)
        later.dispose()
        watch?.dispose()
        events.dispose()
        listening.dispose()
      }
    }
  }

  /** Abgelaufene Abos enden; was sie vorher meldeten, bleibt. */
  function prune(session: string): void {
    const wake = store.of(session)
    const items = wake?.events?.items.filter(({ until }) => until > now())
    if (wake?.events && items && items.length < wake.events.items.length)
      store.save(session, { ...wake, events: { ...wake.events, items } })
  }

  /** Nach einem Absturz: War die letzte Weckung angekommen, gilt sie als gemeldet. */
  function settle(session: string, item: NativeItem): ChatWake | undefined {
    prune(session)
    const wake = store.of(session)
    const id = wake?.file?.sent?.id ?? wake?.daily?.sent?.id ?? wake?.events?.sent?.id
    if (!wake || !id) return wake
    const arrived = item.entry.conversation.history.some(({ commandId }) => commandId === id)
    store.save(session, settled(wake, id, arrived))
    return store.of(session)
  }

  /** Folgt jedem geweckten Chat, dessen Projekt offen ist, und keinem anderen mehr. */
  function sync(): void {
    const live = current() ? store.sessions() : []
    for (const [session, one] of followed) {
      const wake = live.includes(session) ? store.of(session) : undefined
      if (!wake || !listens(wake) || parts.find(session) !== one.item || targetsOf(wake) !== one.targets) {
        one.dispose()
        followed.delete(session)
      }
    }
    for (const session of live) {
      const item = followed.has(session) ? undefined : parts.find(session)
      const wake = item && settle(session, item)
      if (item && wake && listens(wake)) followed.set(session, follow(session, item, wake))
    }
  }

  function save(session: string, wake: ChatWake): RemoteReceipt {
    if (!store.save(session, wake)) return { reason: 'failed' }
    own.nudge(session)
    return { value: true }
  }

  const own = {
    store,
    linksOf,
    accepts,
    sync,
    /** Folgt neu, wem es folgen soll, und sieht bei diesem Chat gleich nach. */
    nudge(session?: string): void {
      sync()
      if (session === undefined) return
      followed.get(session)?.look()
      changed()
    },
    onChanged(listener: () => void): Disposable {
      listeners.add(listener)
      return { dispose: () => void listeners.delete(listener) }
    },
    /** `by`: das Gerät, das es festlegt. */
    async set(item: NativeItem, { on }: Order, by?: string): Promise<RemoteReceipt> {
      const session = item.snapshot.sessionId
      const file = on && withinProject(item.entry.environment, on.file)
      const seen = file && (await markOf(sources.files, item.entry.environment, file))
      if (on && (!file || !seen)) return { reason: 'no-file' }
      if (!current()) return { reason: 'gone' }
      const wake = on && file && seen ? { file, text: on.text, seen, ids: [], by } : undefined
      return save(session, { ...store.of(session), file: wake })
    },
    /** Die tägliche Uhrzeit, ab jetzt; heute nur noch, wenn sie erst kommt. */
    setDaily(item: NativeItem, { on }: DailyOrder, by?: string): RemoteReceipt {
      if (!current()) return { reason: 'gone' }
      const session = item.snapshot.sessionId
      const wake = store.of(session)
      return save(session, { ...wake, daily: on && { ...on, since: now(), woken: wake?.daily?.woken ?? [], by } })
    },
    /** Schreibt die Abos eines Chats, wie sie jetzt gelten sollen. */
    setEvents: (item: NativeItem, events: EventWakes): RemoteReceipt => {
      const session = item.snapshot.sessionId
      return save(session, { ...store.of(session), events })
    },
    /** Was der Mensch am Handy an den Abos ändert; ein Entzug beendet alle sofort. */
    manage(item: NativeItem, { change, subscription }: EventsOrder, by?: string): RemoteReceipt {
      const session = item.snapshot.sessionId
      const wake = store.of(session)
      if (!wake?.events) return { reason: 'changed' }
      const kept = (one: string): boolean =>
        change === 'allow' || (change === 'end' && subscription !== undefined && one !== subscription)
      return save(session, {
        ...wake,
        events: {
          ...wake.events,
          allowed: change === 'end' ? wake.events.allowed : change === 'allow',
          by: change === 'allow' ? by : wake.events.by,
          items: wake.events.items.filter(({ id }) => kept(id)),
          again: wake.events.again && kept(wake.events.again.id) ? wake.events.again : undefined,
          news: wake.events.news.filter((one) => kept(one.subscription))
        }
      })
    },
    viewOf(item: NativeItem): Pick<RemoteView, 'wake' | 'daily' | 'events'> {
      const wake = store.of(item.snapshot.sessionId)
      if (!wake) return {}
      const { file, daily, events } = wake
      const halt = eventsHalt(item, wake, now())
      const ringing = barred(item, daily) ?? halt
      const halted = file && (barred(item, file) ?? fileHalt(item, wake))
      const items = events?.items.filter(({ until }) => until > now()) ?? []
      const held = items.length || events?.news.length || events?.again ? (barred(item, events) ?? halt) : undefined
      return {
        ...(file && { wake: { file: file.file, text: file.text, ...(halted && { halted }) } }),
        ...(daily && { daily: { time: daily.time, text: daily.text, ...(ringing && { halted: ringing }) } }),
        ...(events && {
          events: {
            allowed: events.allowed,
            items: items.map(({ id, to, once, until }) => ({
              ...{ id, once, until },
              ...shownTarget(to)
            })),
            ...(events.again && { again: events.again }),
            ...(held && { halted: held })
          }
        })
      }
    },
    dispose(): void {
      linked.dispose()
      allowedAgain?.()
      followed.forEach((one) => one.dispose())
      followed.clear()
    }
  }
  return own
}
export type Wakes = ReturnType<typeof chatWakes>
