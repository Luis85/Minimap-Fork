/**
 * Nachrichten vom Handy, die auf das Ende des laufenden Auftrags warten, weil der Anbieter im Lauf nichts annimmt
 * (remote-control/64). Sie liegen am Rechner und gehen der Reihe nach ab, auch wenn die Handyseite geschlossen ist. Jedes
 * Ende eines Laufs löst die nächste aus, auch eine Unterbrechung oder ein Fehler (remote-control/251). Sie halten an, wenn
 * zwei Läufe nacheinander scheitern, wenn offen ist, ob die erste ankam, oder wenn einer ihrer Einträge fehlt; dann
 * entscheidet der Nutzer. Nimmt der Chat sie gerade nicht an oder ist sein Ordner zu (remote-control/330), geht sie ab,
 * sobald es wieder geht. Sie enden mit der
 * Freigabe: Danach gilt kein Zugang mehr, für den sie gingen, und sie verfallen (`lapsed-messages.ts`).
 */
import { randomUUID } from 'node:crypto'
import type { RemotePause, RemoteReceipt, RemoteRow, RemoteView } from '../../shared/remote'
import type { RemoteAttached } from '../../shared/remote/images'
import { mentionKey, type RemoteMention } from '../../shared/remote/mentions'
import type { NativeSnapshot } from '../../shared/sessions/native-session'
import type { Disposable } from '../ports/disposable'
import type { HeldMessage } from '../ports/held-messages'
import type { Logger } from '../ports/logger'
import type { Mentioned } from './mentions'
import type { LapsedMessages } from './lapsed-messages'
import type { NativeItem } from './sources'
import { hasBegun, turnOf } from './turns'

type RunId = Extract<NativeSnapshot, { phase: 'active' }>['runId']
/** Diese Einträge, die mitgehen sollten, gibt es nicht mehr. */
type Missing = Extract<Mentioned, { reason: unknown }>
/** Vor der Übergabe abgelehnt. Nur der Nutzer darf den Auftrag noch einmal anstoßen. */
type TooMany = { referenceCount: number }
/**
 * `early`: Es ging nichts hinaus, gleich noch einmal. `occupied`: Der Ordner ist zu, weil dort jemand schreibt, der ihn
 * nicht teilt, oder eine Session gerade startet oder stoppt. `refused`: Es geht gerade nicht, etwa weil das Projekt zu ist.
 * `declined`: Der Anbieter nahm sie nicht an, etwa weil das Konto abgemeldet ist. `unsuited`: So nimmt er sie nie an.
 * `unclear`: Ob sie ankam, ist offen. `revoked`: Der Zugang des Geräts ist entzogen. `forbidden`: Der Chat handelt ohne
 * Rückfrage, und dem Gerät fehlt dafür das Recht (`order-right.ts`).
 */
export type WaitingOutcome =
  | 'sent'
  | 'early'
  | 'occupied'
  | 'refused'
  | 'declined'
  | 'unsuited'
  | 'unclear'
  | 'revoked'
  | 'forbidden'
  | Missing
  | TooMany
/** Mit `after` geht sie von selbst auf diesen Lauf; ohne hat gerade jemand „Fortsetzen“ gewählt. */
export type StartWaiting = (commandId: string, after: RunId | undefined) => Promise<WaitingOutcome>
interface Message {
  text: string
  attached: RemoteAttached | undefined
  /** Die angehängten Einträge mit ihren Titeln. */
  named?: readonly RemoteMention[] | undefined
  start: StartWaiting
  /** Das Gerät, das sie schickte. */
  device?: string | undefined
  /** Sie geht nicht mehr ab, weil ihr Gerät oder die Freigabe weg ist (E234, E336). */
  expired?: (() => void) | undefined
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
  /** Ihrem Gerät fehlte beim letzten Versuch das Recht; die übrigen gehen ihr vor. */
  barred?: boolean
  /** Als wievielte sie kam: Die eines Geräts gehen immer in dieser Reihenfolge ab. */
  place: number
}
interface Queue {
  messages: Waiting[]
  /** Der Lauf, auf dessen Ende sie warten. */
  after: RunId | undefined
  /** Warum sie pausieren. */
  paused: RemotePause | TooMany | undefined
  /** Wie oft der Ordner nacheinander zu war; ab eins wartet sie ruhig auf ihn, ohne zu pausieren. */
  shut: number
  /** Der Grund, der zuletzt im Protokoll stand. */
  noted: string | undefined
  sending: boolean
  /** Bei der ersten ist offen, ob sie ankam. */
  unclear: boolean
  /** Der Stand des Chats, als er sie nicht annahm; ein anderer ist ein Grund, es wieder zu versuchen. */
  refusedAt: string | undefined
  /** Wie oft der Anbieter sie nacheinander nicht annahm. */
  declines: number
  retry: ReturnType<typeof setTimeout> | undefined
  listening: Disposable
}

const MOST = 10
/** So oft und in diesem Abstand geht eine Nachricht noch einmal los, wenn der Chat seinen Lauf noch abschließt. */
const TRIES = 20
const PAUSE_MS = 250
/** So oft sieht Minimap nach, ob der Chat sie wieder annimmt. */
const AGAIN_MS = 15_000
/** Ein Ordner ist oft nur kurz zu: erst nach einer Sekunde, dann in wachsendem Abstand bis `AGAIN_MS`. */
const SHUT_MS = 1_000
/** Lehnte der Anbieter ab, hinterlässt jeder Versuch dort eine Spur: erst nach einer Minute, dann in wachsendem Abstand. */
const DECLINED_MS = 60_000
const LONGEST_MS = 15 * 60_000

/** Ob schon der Lauf davor scheiterte: Dann beginnt nichts mehr von selbst, sonst reihte sich Fehler an Fehler. */
const failedTwice = (item: NativeItem): boolean => {
  const last = item.entry.conversation.history.slice(-2)
  return last.length === 2 && last.every(({ events }) => events.some(({ kind }) => kind === 'failed'))
}
/** Gesperrte hinter die übrigen, sonst wie sie kamen. */
const inOrder = (one: Waiting, other: Waiting): number =>
  Number(!!one.barred) - Number(!!other.barred) || one.place - other.place
const missingIn = (outcome: WaitingOutcome): ReadonlySet<string> =>
  new Set(typeof outcome === 'object' && 'missing' in outcome ? outcome.missing.map(mentionKey) : [])
const pauseFor = (outcome: Missing | TooMany): 'missing' | TooMany => ('missing' in outcome ? 'missing' : outcome)
const standOf = ({ snapshot }: NativeItem): string => `${snapshot.phase} ${snapshot.lastRun?.runId}`

/** Was davon einen Neustart überlebt. */
const heldOf = ({ id, request, text, attached, named, device }: Waiting, unclear: boolean): HeldMessage => ({
  ...{ id, request, text, attached, device },
  ...(named?.length && { mentions: [...named] }),
  ...(attached?.images && { images: attached.images.length }),
  ...(attached?.files && { files: attached.files.map(({ name }) => name) }),
  ...(unclear && { unclear: true as const })
})

/** `held` merkt sich jede, bis sie abging oder zurückgenommen ist. */
export function waitingMessages(
  held: Pick<LapsedMessages, 'hold' | 'update' | 'release' | 'expire'>,
  log: Pick<Logger, 'info'>
) {
  const queues = new Map<NativeItem, Queue>()
  let places = 0
  /** Was schon in der Warteschlange stand: Noch einmal geschickt, geht es nicht doppelt ab. */
  const taken = new WeakMap<NativeItem, Set<string>>()
  const listeners = new Set<() => void>()
  const changed = (): void => listeners.forEach((listener) => listener())

  function drop(item: NativeItem, queue: Queue): void {
    clearTimeout(queue.retry)
    queue.listening.dispose()
    queues.delete(item)
  }
  function shift(item: NativeItem, queue: Queue): void {
    const gone = queue.messages.shift()
    if (gone) held.release(item, gone.request)
    queue.unclear = false
    queue.shut = 0
    queue.noted = undefined
    if (!queue.messages.length) drop(item, queue)
  }
  /** Der Grund, ohne die Nachricht; jeder Versuch mit demselben Ergebnis nennt ihn nicht noch einmal. */
  function note(queue: Queue, reason: string): void {
    if (queue.noted === reason) return
    queue.noted = reason
    log.info('remote-message.held', { reason })
  }
  function pause(queue: Queue, why: RemotePause | TooMany, reason?: string): void {
    queue.after = undefined
    queue.paused = why
    note(queue, reason ?? (typeof why === 'object' ? 'too-many-references' : why))
    changed()
  }
  /** Der Chat nimmt sie nicht an: Sie wartet, bis er es wieder kann, ohne `delay` bis sich an ihm etwas ändert. */
  function block(item: NativeItem, queue: Queue, reason: string, delay: number | undefined): void {
    pause(queue, 'blocked', reason)
    retryAfter(item, queue, delay)
  }
  /** Nur der Ordner ist zu: Sie wartet weiter, und niemand muss etwas tun. */
  function awaitFolder(item: NativeItem, queue: Queue): void {
    queue.after = undefined
    note(queue, 'occupied')
    retryAfter(item, queue, Math.min(SHUT_MS * 2 ** queue.shut++, AGAIN_MS))
  }
  function retryAfter(item: NativeItem, queue: Queue, delay: number | undefined): void {
    queue.refusedAt = standOf(item)
    clearTimeout(queue.retry)
    queue.retry = delay === undefined ? undefined : setTimeout(() => again(item, queue), delay)
  }
  /** Dem Gerät der ersten fehlt das Recht: Die übrigen gehen vor. Fehlt es allen, warten sie, bis es wieder da ist. */
  function setAside(item: NativeItem, queue: Queue, first: Waiting): boolean {
    for (const message of queue.messages) if (message.device === first.device) message.barred = true
    queue.messages.sort(inOrder)
    if (queue.messages.every(({ barred }) => barred)) {
      pause(queue, 'right')
      retryAfter(item, queue, AGAIN_MS)
      return false
    }
    return true
  }
  const retries = ({ paused, shut }: Queue): boolean => paused === 'blocked' || paused === 'right' || shut > 0
  function again(item: NativeItem, queue: Queue): void {
    if (queues.get(item) === queue && retries(queue)) resume(item, queue, true)
  }
  /** Ein Ereignis oder ein neuer Stand des Chats: Ist der erwartete Lauf vorbei? */
  function follow(item: NativeItem, queue: Queue): void {
    const { phase, lastRun } = item.snapshot
    if (queue.sending || queue.unclear) return
    if (retries(queue) && phase !== 'ended' && queue.refusedAt !== standOf(item)) return again(item, queue)
    if (queue.paused || queue.after === undefined || phase === 'active') return
    const kind = lastRun?.result.kind
    if (kind === 'failed' && failedTwice(item)) pause(queue, 'failed')
    // Die Verbindung riss ab, oder jemand beendete den Chat: Erst wenn er wieder da ist, geht es weiter.
    else if (phase === 'ended' && kind !== 'failed') block(item, queue, 'ended', undefined)
    else void next(item, queue, true)
  }
  /**
   * Es geht weiter, die älteste zuerst: gleich, wenn der Chat frei ist, sonst nach dem laufenden Auftrag. `alone`: von
   * selbst, nicht weil es jemand wählte.
   */
  function resume(item: NativeItem, queue: Queue, alone = false): void {
    const [first] = queue.messages
    if (!first || queue.sending) return
    // War sie doch angekommen, geht sie nicht noch einmal; sonst ist es ein neuer Auftrag.
    if (hasBegun(item, first.id)) shift(item, queue)
    else if (first.tried) first.id = randomUUID()
    if (queues.get(item) !== queue) return
    clearTimeout(queue.retry)
    queue.unclear = false
    queue.paused = undefined
    for (const message of queue.messages) message.barred = false
    queue.messages.sort(inOrder)
    const state = item.snapshot
    queue.after = state.phase === 'active' ? state.runId : undefined
    if (state.phase !== 'active') void next(item, queue, alone)
    else {
      queue.shut = 0
      changed()
    }
  }
  /** Schickt die erste und wartet dann auf ihren Lauf. */
  async function next(item: NativeItem, queue: Queue, alone: boolean): Promise<void> {
    const [first] = queue.messages
    if (!first || queue.sending) return
    queue.sending = true
    // Stürzt die App jetzt ab, ist danach offen, ob sie ankam.
    held.update(item, heldOf(first, true))
    const outcome = await deliver(item, first, alone)
    queue.sending = false
    if (outcome === 'sent') held.release(item, first.request)
    else held.update(item, heldOf(first, outcome === 'unclear'))
    // Inzwischen endete die Freigabe.
    if (queues.get(item) !== queue) return
    first.missing = missingIn(outcome)
    if (outcome === 'sent') shift(item, queue)
    if (outcome === 'revoked') {
      first.expired?.()
      shift(item, queue)
      changed()
      return next(item, queue, alone)
    }
    if (outcome === 'forbidden') {
      if (setAside(item, queue, first)) return next(item, queue, alone)
      return
    }
    // Schon beim ersten Hinweis auf eine Pause ist der Ordner wieder frei.
    if (outcome !== 'occupied') queue.shut = 0
    goAfter(item, queue, outcome)
    if (outcome === 'sent') queue.declines = 0
    queue.unclear = outcome === 'unclear'
    follow(item, queue)
    changed()
  }
  /** Worauf die nächste jetzt wartet. */
  function goAfter(item: NativeItem, queue: Queue, outcome: Exclude<WaitingOutcome, 'revoked' | 'forbidden'>): void {
    const { snapshot } = item
    const running = snapshot.phase === 'active' ? snapshot.runId : undefined
    // Kam ihr jemand mit einem eigenen Auftrag zuvor, wartet sie auch den ab.
    if (outcome === 'sent' || (outcome === 'early' && running !== undefined))
      queue.after = running ?? snapshot.lastRun?.runId
    else if (outcome === 'occupied') awaitFolder(item, queue)
    else if (typeof outcome === 'object') pause(queue, pauseFor(outcome))
    else block(item, queue, outcome, delayAfter(queue, outcome))
  }
  /** Wann es der nächste Versuch wert ist; `undefined`: nicht von selbst. */
  function delayAfter(queue: Queue, outcome: WaitingOutcome): number | undefined {
    if (outcome === 'early' || outcome === 'refused') return AGAIN_MS
    return outcome === 'declined' ? Math.min(DECLINED_MS * 2 ** queue.declines++, LONGEST_MS) : undefined
  }
  async function deliver(item: NativeItem, message: Waiting, alone: boolean): Promise<WaitingOutcome> {
    message.tried = true
    for (let tries = 1; ; tries++) {
      const after = alone ? item.snapshot.lastRun?.runId : undefined
      if (alone && after === undefined) return 'refused'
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
      () => follow(item, queue),
      () => follow(item, queue)
    )
    const queue: Queue = {
      messages: [],
      after: undefined,
      paused: undefined,
      shut: 0,
      noted: undefined,
      sending: false,
      unclear: false,
      refusedAt: undefined,
      declines: 0,
      retry: undefined,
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
     * Reiht sie hinten an. Das setzt auch fort, was vor ihr pausierte; bei ungewissem Ausgang oder zu vielen Verweisen
     * entscheidet der Nutzer über die erste. `request`: die Kennung ihres Auftrags.
     */
    add(item: NativeItem, { request, ...message }: Message & { request: string }): RemoteReceipt {
      const known = taken.get(item) ?? new Set()
      if (known.has(request)) return { value: true }
      if ((queues.get(item)?.messages.length ?? 0) >= MOST) return { reason: 'unsuited' }
      const queue = open(item)
      const added = { ...message, request, id: request, place: places++ }
      queue.messages.push(added)
      held.hold(item, heldOf(added, false))
      taken.set(item, known.add(request))
      if (!queue.unclear && typeof queue.paused !== 'object' && (queue.paused || queue.after === undefined))
        resume(item, queue)
      changed()
      return { value: true }
    },
    withdraw(item: NativeItem, id: string): RemoteReceipt {
      const queue = queues.get(item)
      const at = queue?.messages.findIndex((message) => message.id === id) ?? -1
      if (!queue || at < 0 || (queue.sending && at === 0)) return { reason: 'changed' }
      const { request } = queue.messages[at]!
      const answered =
        at === 0 && (queue.unclear || typeof queue.paused === 'object' || queue.paused === 'missing' || retries(queue))
      if (at === 0) shift(item, queue)
      else {
        queue.messages.splice(at, 1)
        held.release(item, request)
      }
      // Der Text steht wieder im Eingabefeld und darf unverändert noch einmal kommen.
      taken.get(item)?.delete(request)
      // Nur sie hielt die übrigen auf.
      if (answered) resume(item, queue)
      changed()
      return { value: true }
    },
    /** Die Freigabe endete: Nichts geht mehr ab. */
    dispose: (): void =>
      queues.forEach((queue, item) => {
        for (const { request, expired } of queue.messages) {
          held.expire(item, request)
          expired?.()
        }
        drop(item, queue)
      }),
    /** Setzt pausierte fort; sie gehen danach der Reihe nach. */
    goOn(item: NativeItem): RemoteReceipt {
      const queue = queues.get(item)
      if (!queue?.paused || queue.sending) return { reason: 'changed' }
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
          ...(paused && { paused: true as const, why: typeof paused === 'object' ? ('failed' as const) : paused }),
          ...(typeof paused === 'object' && paused),
          ...(queue.shut > 0 && { folder: true as const }),
          ...(queue.unclear && { unclear: true as const })
        }
      }
    }
  }
}
