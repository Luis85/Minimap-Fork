/**
 * Weckt Chats (remote-control/124, 138): Ändert sich die Datei, die ein Mensch für den Chat gewählt hat, geht dessen fester
 * Text als Auftrag ab; tritt ein, was der Agent abonniert hat, eine Nachricht, die alles Neue nennt. Beides wartet, bis der
 * Chat frei ist, und geht dann zusammen. Es gilt, solange die Freigabe läuft; was sich dazwischen änderte, fällt beim
 * nächsten Beginn auf, weil der gemeldete Stand gespeichert ist.
 *
 * Was der Chat selbst auslöst, weckt ihn nicht (`wake-file.ts`, `wake-own.ts`); was so nicht auffällt, begrenzen die Grenzen
 * in `wake-limits.ts`.
 */
import { randomUUID } from 'node:crypto'
import type { RemoteAction, RemoteReceipt, RemoteView } from '../../shared/remote'
import type { ChatWake, ChatWakes, EventWakes, FileWake } from '../ports/chat-wakes'
import type { Disposable } from '../ports/disposable'
import { listens } from './resting'
import type { NativeItem, RemoteSources } from './sources'
import type { StartWaiting } from './waiting-messages'
import { followEvents } from './wake-events'
import { followFile, markOf, withinProject } from './wake-file'
import { dayOver, eventsHalt, fileHalt, MOST, MOST_A_DAY, nextAt } from './wake-limits'
import { newsText } from './wake-line'

/** So lange muss Ruhe sein: Mehrere Änderungen kurz nacheinander ergeben eine Nachricht. */
export const QUIET_MS = 2_000

type Order = Extract<RemoteAction, { decision: 'wake' }>
type EventsOrder = Extract<RemoteAction, { decision: 'events' }>

interface WakeParts {
  store: ChatWakes
  sources: Pick<RemoteSources, 'files' | 'watcher' | 'log' | 'clock' | 'promptText' | 'events'>
  /** Die nativen Chats der offenen Projekte unter ihrer Kennung. */
  find(session: string): NativeItem | undefined
  /** Übergibt den Text wie eine wartende Nachricht (64). */
  starter(item: NativeItem, prompt: string): StartWaiting
  /** Es warten noch Nachrichten eines Menschen; sie gehen vor. */
  waits(item: NativeItem): boolean
  /** Ob die Freigabe noch läuft. */
  current(): boolean
}

interface Followed extends Disposable {
  item: NativeItem
  /** Woran es hört; ändert es sich, folgt es neu. */
  targets: string
}

/** Was jetzt hinausgeht. */
interface Due {
  content?: string | undefined
  news?: EventWakes['news'] | undefined
}

const targetsOf = ({ file, events }: ChatWake): string =>
  JSON.stringify([
    file?.file,
    events?.items.flatMap(({ id, to }) => ('file' in to ? [id] : [])),
    !!events?.items.length
  ])

/** Der Stand, nachdem die Weckung hinausging, oder ohne sie, wenn sie scheiterte. */
function settled({ file, events }: ChatWake, id: string, arrived: boolean): ChatWake {
  const { sent, ...ownFile } = file ?? {}
  const { sent: told, ...ownEvents } = events ?? {}
  const seen = arrived && sent?.id === id ? { seen: sent.content } : {}
  const reported = new Set(arrived && told?.id === id ? told.news : [])
  return {
    ...(file && {
      file: { ...(ownFile as FileWake), ...seen, ids: arrived ? file.ids : file.ids.filter((one) => one !== id) }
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

export function chatWakes({ store, sources, find, starter, waits, current }: WakeParts) {
  const { now } = sources.clock
  const followed = new Map<string, Followed>()
  const listeners = new Set<() => void>()
  const changed = (): void => listeners.forEach((listener) => listener())

  function follow(session: string, item: NativeItem, begun: ChatWake): Followed {
    const { environment } = item.entry
    let timer: ReturnType<typeof setTimeout> | undefined
    let later: ReturnType<typeof setTimeout> | undefined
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
    /** Sieht zu dieser Zeit wieder nach, auch wenn bis dahin nichts geschieht. */
    function lookAt(time: number): void {
      clearTimeout(later)
      if (!disposed) later = setTimeout(look, Math.max(0, time - now()))
    }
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
    /** Diesen Inhalt schrieb der Chat selbst: Er gilt als gemeldet. */
    async function keepOwn(): Promise<void> {
      const { file } = store.of(session) ?? {}
      const content = file && (await markOf(sources.files, environment, file.file))
      const wake = store.of(session)
      if (!disposed && wake?.file && content !== undefined && content !== wake.file.seen)
        store.save(session, { ...wake, file: { ...wake.file, seen: content } })
    }
    /** Die abonnierten Neuigkeiten, wenn sie jetzt gehen dürfen. */
    function dueNews(wake: ChatWake): Due['news'] {
      if (!wake.events?.news.length) return undefined
      const halted = eventsHalt(item, wake, now())
      if (halted === 'day') lookAt(dayOver(wake.events))
      const next = nextAt(wake.events)
      if (!halted && next > now()) lookAt(next)
      return halted || next > now() ? undefined : wake.events.news
    }
    async function check(): Promise<void> {
      if (sending || !current()) return
      prune(session)
      const { file } = store.of(session) ?? {}
      const content = file && (await markOf(sources.files, environment, file.file))
      await events.readFiles()
      const wake = store.of(session)
      if (disposed || !wake) return
      const fresh = content !== undefined && wake.file?.file === file?.file && content !== wake.file?.seen
      const news = dueNews(wake)
      const due: Due = { content: fresh && !fileHalt(item, wake) ? content : undefined, news }
      // Nach dem Lauf, nach einer Nachricht oder beim nächsten Anlass sieht `look` wieder nach.
      if ((!due.content && !due.news) || item.snapshot.phase === 'active' || waits(item)) return changed()
      sending = true
      await wakeUp(wake, due).finally(() => (sending = false))
      changed()
    }
    async function wakeUp(wake: ChatWake, { content, news }: Due): Promise<void> {
      const id = randomUUID()
      const file = wake.file && {
        ...wake.file,
        ...(content && { sent: { id, content }, ids: [...wake.file.ids, id].slice(-MOST) })
      }
      const told = wake.events && {
        ...wake.events,
        ...(news && {
          sent: { id, news: news.map((one) => one.id) },
          woken: [...wake.events.woken, { id, at: now() }].slice(-MOST_A_DAY)
        })
      }
      // Lässt es sich nicht speichern, ginge dieselbe Weckung nach einem Neustart noch einmal ab.
      if (!store.save(session, { file, events: told })) return
      const lines = news?.map(({ line }) => line)
      const prompt = [...(content && file ? [file.text] : []), ...(lines ? [newsText(lines, sources.promptText)] : [])]
      const outcome = await starter(item, prompt.join('\n\n'))(id, undefined).catch(() => 'unclear' as const)
      const after = store.of(session)
      // Ob sie ankam, ist bei `unclear` offen: Dann geht sie wie jede Nachricht nicht von selbst noch einmal ab.
      if (after) store.save(session, settled(after, id, outcome === 'sent' || outcome === 'unclear'))
      if (outcome === 'early') look()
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
      dispose() {
        disposed = true
        clearTimeout(timer)
        clearTimeout(later)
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
    const id = wake?.file?.sent?.id ?? wake?.events?.sent?.id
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
      if (!wake || !listens(wake) || find(session) !== one.item || targetsOf(wake) !== one.targets) {
        one.dispose()
        followed.delete(session)
      }
    }
    for (const session of live) {
      const item = followed.has(session) ? undefined : find(session)
      const wake = item && settle(session, item)
      if (item && wake && listens(wake)) followed.set(session, follow(session, item, wake))
    }
  }

  function save(session: string, wake: ChatWake): RemoteReceipt {
    if (!store.save(session, wake)) return { reason: 'failed' }
    sync()
    changed()
    return { value: true }
  }

  return {
    store,
    sync,
    onChanged(listener: () => void): Disposable {
      listeners.add(listener)
      return { dispose: () => void listeners.delete(listener) }
    },
    async set(item: NativeItem, { on }: Order): Promise<RemoteReceipt> {
      const session = item.snapshot.sessionId
      const file = on && withinProject(item.entry.environment, on.file)
      const seen = file && (await markOf(sources.files, item.entry.environment, file))
      if (on && (!file || !seen)) return { reason: 'no-file' }
      if (!current()) return { reason: 'gone' }
      const wake = on && file && seen ? { file, text: on.text, seen, ids: [] } : undefined
      return save(session, { ...store.of(session), file: wake })
    },
    /** Schreibt die Abos eines Chats, wie sie jetzt gelten sollen. */
    setEvents: (item: NativeItem, events: EventWakes): RemoteReceipt => {
      const session = item.snapshot.sessionId
      return save(session, { ...store.of(session), events })
    },
    /** Was der Mensch am Handy an den Abos ändert; ein Entzug beendet alle sofort. */
    manage(item: NativeItem, { change, subscription }: EventsOrder): RemoteReceipt {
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
          items: wake.events.items.filter(({ id }) => kept(id)),
          news: wake.events.news.filter((one) => kept(one.subscription))
        }
      })
    },
    viewOf(item: NativeItem): Pick<RemoteView, 'wake' | 'events'> {
      const wake = store.of(item.snapshot.sessionId)
      if (!wake) return {}
      const { file, events } = wake
      const halted = file && fileHalt(item, wake)
      const items = events?.items.filter(({ until }) => until > now()) ?? []
      const held = items.length || events?.news.length ? eventsHalt(item, wake, now()) : undefined
      return {
        ...(file && { wake: { file: file.file, text: file.text, ...(halted && { halted }) } }),
        ...(events && {
          events: {
            allowed: events.allowed,
            items: items.map(({ id, to, once, until }) => ({
              ...{ id, once, until },
              ...('file' in to ? { file: to.file } : { event: to.event, where: to.where })
            })),
            ...(held && { halted: held })
          }
        })
      }
    },
    dispose(): void {
      followed.forEach((one) => one.dispose())
      followed.clear()
    }
  }
}
export type Wakes = ReturnType<typeof chatWakes>
