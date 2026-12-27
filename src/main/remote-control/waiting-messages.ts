/**
 * Nachrichten vom Handy, die auf das Ende des laufenden Auftrags warten, weil der Anbieter im Lauf nichts annimmt
 * (remote-control/64). Sie liegen am Rechner und gehen der Reihe nach ab, auch wenn die Handyseite geschlossen ist. Nur ein
 * abgeschlossener Lauf löst die nächste aus; nach einem Abbruch, einem Fehler oder einer Ablehnung pausieren sie, bis
 * jemand sie fortsetzt oder eine weitere schreibt (remote-control/244). Sie enden mit der Freigabe: Danach gilt kein Zugang mehr, für den sie gingen.
 */
import { randomUUID } from 'node:crypto'
import type { RemotePause, RemoteReceipt, RemoteRow, RemoteView } from '../../shared/remote'
import type { RemoteAttached } from '../../shared/remote/images'
import { mentionKey, type RemoteMention } from '../../shared/remote/mentions'
import type { NativeEvent, NativeSnapshot } from '../../shared/sessions/native-session'
import type { Disposable } from '../ports/disposable'
import type { Mentioned } from './mentions'
import type { NativeItem } from './sources'

type RunId = Extract<NativeSnapshot, { phase: 'active' }>['runId']
/** Diese Einträge, die mitgehen sollten, gibt es nicht mehr. */
type Missing = Extract<Mentioned, { reason: unknown }>
/**
 * `early`: Es ging nichts hinaus, gleich noch einmal. `refused`: Sie bleibt liegen. `unclear`: Ob sie ankam, ist offen.
 * `revoked`: Der Zugang des Geräts ist entzogen.
 */
export type WaitingOutcome = 'sent' | 'early' | 'refused' | 'unclear' | 'revoked' | Missing
/** Mit `after` geht sie von selbst auf diesen Lauf; ohne hat gerade jemand „Fortsetzen“ gewählt. */
export type StartWaiting = (commandId: string, after: RunId | undefined) => Promise<WaitingOutcome>
interface Message {
  text: string
  attached: RemoteAttached | undefined
  /** Die angehängten Einträge mit ihren Titeln. */
  named?: readonly RemoteMention[] | undefined
  start: StartWaiting
  /** Das Gerät, dem sie gehört; ohne gehört sie allen (die App mit Fenster). */
  sender: string | undefined
}
interface Waiting extends Message {
  /** Die Kennung ihres nächsten Auftrags. */
  id: string
  /** Die Kennung, unter der das Handy sie schickte. */
  request: string
  /** Welche ihrer Einträge es nicht mehr gibt. */
  missing?: ReadonlySet<string>
  /** Sie ging schon einmal hinaus; der nächste Versuch ist ein neuer Auftrag. */
  tried?: boolean
}
interface Queue {
  messages: Waiting[]
  /** Der Lauf, auf dessen Abschluss sie warten. */
  after: RunId | undefined
  /** Warum sie pausieren. */
  paused: RemotePause | undefined
  sending: boolean
  /** Bei der ersten ist offen, ob sie ankam. */
  unclear: boolean
  listening: Disposable
}

/** Ohne `sender` fragt niemand nach dem Gerät. */
const belongs = (message: Message | undefined, sender: string | undefined): boolean =>
  sender === undefined || message?.sender === sender

const MOST = 10
/** So oft und in diesem Abstand geht eine Nachricht noch einmal los, wenn der Chat seinen Lauf noch abschließt. */
const TRIES = 20
const PAUSE_MS = 250

const turnOf = (item: NativeItem, id: string) =>
  item.entry.conversation.history.find(({ commandId }) => commandId === id)
const arrived = (item: NativeItem, id: string): boolean =>
  !!turnOf(item, id)?.events.some(({ kind }) => kind === 'started')
/** Eine abgelehnte oder ungeklärte Freigabe hält an, was danach kommen sollte. */
function pauseBy(event: NativeEvent): RemotePause | undefined {
  if (event.kind !== 'resolved') return undefined
  if (event.decision === 'deny') return 'denied'
  return event.decision === 'unknown' ? 'unanswered' : undefined
}

export type WaitingMessages = ReturnType<typeof waitingMessages>

export function waitingMessages() {
  const queues = new Map<NativeItem, Queue>()
  /** Was schon in der Warteschlange stand: Noch einmal geschickt, geht es nicht doppelt ab. */
  const taken = new WeakMap<NativeItem, Set<string>>()
  const listeners = new Set<() => void>()
  const changed = (): void => listeners.forEach((listener) => listener())

  function drop(item: NativeItem, queue: Queue): void {
    queue.listening.dispose()
    queues.delete(item)
  }
  function shift(item: NativeItem, queue: Queue): void {
    queue.messages.shift()
    queue.unclear = false
    if (!queue.messages.length) drop(item, queue)
  }
  function pause(queue: Queue, why: RemotePause): void {
    queue.after = undefined
    queue.paused = why
    changed()
  }
  /** Ein Ereignis oder ein neuer Stand des Chats: Ist der erwartete Lauf vorbei? */
  function follow(item: NativeItem, queue: Queue): void {
    const { phase, lastRun } = item.snapshot
    if (queue.sending || queue.after === undefined || phase === 'active') return
    if (lastRun?.runId !== queue.after) return pause(queue, 'blocked')
    const { kind } = lastRun.result
    if (kind === 'completed') void next(item, queue)
    else pause(queue, kind === 'interrupted' ? 'interrupted' : 'failed')
  }
  /** Es geht weiter, die älteste zuerst: gleich, wenn der Chat frei ist, sonst nach dem laufenden Auftrag. */
  function resume(item: NativeItem, queue: Queue): void {
    const [first] = queue.messages
    if (!first || queue.sending) return
    // War sie doch angekommen, geht sie nicht noch einmal; sonst ist es ein neuer Auftrag.
    if (arrived(item, first.id)) shift(item, queue)
    else if (first.tried) first.id = randomUUID()
    queue.unclear = false
    queue.paused = undefined
    const state = item.snapshot
    queue.after = state.phase === 'active' ? state.runId : undefined
    if (state.phase !== 'active') void next(item, queue)
  }
  /** Schickt die erste und wartet dann auf ihren Lauf. */
  async function next(item: NativeItem, queue: Queue): Promise<void> {
    const [first] = queue.messages
    if (!first || queue.sending) return
    queue.sending = true
    const outcome = await deliver(item, first, queue.after)
    queue.sending = false
    const missing = typeof outcome === 'object' ? outcome.missing : []
    first.missing = new Set(missing.map(mentionKey))
    if (outcome === 'sent') shift(item, queue)
    if (outcome === 'revoked') {
      shift(item, queue)
      changed()
      return next(item, queue)
    }
    const state = item.snapshot
    const sent = outcome === 'sent'
    // Kam ihr jemand mit einem eigenen Auftrag zuvor, wartet sie auch den ab.
    if (sent || (outcome === 'early' && state.phase === 'active'))
      queue.after = state.phase === 'active' ? state.runId : state.lastRun?.runId
    else pause(queue, missing.length ? 'missing' : 'blocked')
    queue.unclear = outcome === 'unclear'
    follow(item, queue)
    changed()
  }
  async function deliver(item: NativeItem, message: Waiting, after: RunId | undefined) {
    message.tried = true
    for (let tries = 1; ; tries++) {
      // Wirft die Übergabe, kann sie schon hinausgegangen sein: nie von selbst noch einmal.
      const outcome = await message.start(message.id, after).catch(() => 'unclear' as const)
      if (outcome !== 'early' || item.snapshot.phase === 'active' || tries === TRIES) return outcome
      await new Promise((resolve) => setTimeout(resolve, PAUSE_MS))
    }
  }
  function open(item: NativeItem): Queue {
    const known = queues.get(item)
    if (known) return known
    const listening = item.subscribe(
      (event) => {
        const why = pauseBy(event)
        if (why) pause(queue, why)
        follow(item, queue)
      },
      () => follow(item, queue)
    )
    const queue: Queue = {
      messages: [],
      after: undefined,
      paused: undefined,
      sending: false,
      unclear: false,
      listening
    }
    queues.set(item, queue)
    return queue
  }

  /** Was das Handy davon zeigt; eine, die schon im Verlauf steht, nicht mehr. */
  function shown(item: NativeItem, queue: Queue) {
    return queue.messages.filter(({ id }) => queue.unclear || !turnOf(item, id))
  }

  return {
    onChanged(listener: () => void): Disposable {
      listeners.add(listener)
      return { dispose: () => void listeners.delete(listener) }
    },
    has: (item: NativeItem): boolean => queues.has(item),
    /** Ob irgendwo eine wartet, auch eine pausierte. */
    any: () => queues.size > 0,
    /** Ob diese Nachricht schon hier stand, auch wenn sie inzwischen abging. */
    took: (item: NativeItem, request: string): boolean => !!taken.get(item)?.has(request),
    /**
     * Reiht sie hinten an. Das setzt auch fort, was vor ihr pausierte; nur wenn offen ist, ob die erste ankam, wartet alles
     * auf die Antwort des Nutzers. `request`: die Kennung ihres Auftrags.
     */
    add(item: NativeItem, { request, ...message }: Message & { request: string }): RemoteReceipt {
      const known = taken.get(item) ?? new Set()
      if (known.has(request)) return { value: true }
      if ((queues.get(item)?.messages.length ?? 0) >= MOST) return { reason: 'unsuited' }
      const queue = open(item)
      queue.messages.push({ ...message, request, id: request })
      taken.set(item, known.add(request))
      if (!queue.unclear && (queue.paused || queue.after === undefined)) resume(item, queue)
      changed()
      return { value: true }
    },
    withdraw(item: NativeItem, id: string, sender?: string): RemoteReceipt {
      const queue = queues.get(item)
      const at = queue?.messages.findIndex((message) => message.id === id && belongs(message, sender)) ?? -1
      if (!queue || at < 0 || (queue.sending && at === 0)) return { reason: 'changed' }
      const { request } = queue.messages[at]!
      const answered = at === 0 && queue.unclear
      if (at === 0) shift(item, queue)
      else queue.messages.splice(at, 1)
      // Der Text steht wieder im Eingabefeld und darf unverändert noch einmal kommen.
      taken.get(item)?.delete(request)
      // Nur ihr Ausgang hielt die übrigen auf.
      if (answered) resume(item, queue)
      changed()
      return { value: true }
    },
    /** Setzt pausierte fort, wenn die erste diesem Gerät gehört; die übrigen gehen danach der Reihe nach. */
    goOn(item: NativeItem, sender?: string): RemoteReceipt {
      const queue = queues.get(item)
      if (!queue?.paused || queue.sending || !belongs(queue.messages[0], sender)) return { reason: 'changed' }
      resume(item, queue)
      changed()
      return { value: true }
    },
    /**
     * Der Status, den das Handy zeigt (remote-control/245): Geht es von selbst weiter, arbeitet der Chat, auch zwischen zwei
     * Läufen; pausieren sie, braucht er den Nutzer. Was sich am Chat tun lässt, richtet sich weiter nach dem Lauf.
     */
    statusOf(item: NativeItem, status: RemoteRow['status']): RemoteRow['status'] {
      const queue = queues.get(item)
      if (!queue || status !== 'free') return status
      return queue.paused ? 'needs-you' : 'running'
    },
    /** Wie viele warten, für die Zeile der Übersicht. */
    countOf(item: NativeItem): Pick<RemoteRow, 'waits'> {
      const queue = queues.get(item)
      const waits = queue && shown(item, queue).length
      return waits ? { waits } : {}
    },
    viewOf(item: NativeItem): Pick<RemoteView, 'waiting'> {
      const queue = queues.get(item)
      if (!queue) return {}
      const messages = shown(item, queue).map(({ id, text, attached, named, missing }) => ({
        id,
        text,
        ...(attached?.images && { images: attached.images.length }),
        ...(attached?.files && { files: attached.files.map(({ name }) => name) }),
        ...(named?.length && {
          mentions: named.map((one) => ({ ...one, ...(missing?.has(mentionKey(one)) && { gone: true as const }) }))
        })
      }))
      if (!messages.length) return {}
      const { paused } = queue
      return {
        waiting: {
          messages,
          ...(paused && { paused: true as const, why: paused }),
          ...(queue.unclear && { unclear: true as const })
        }
      }
    }
  }
}
