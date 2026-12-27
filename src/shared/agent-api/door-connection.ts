/**
 * Eine Verbindung zur lokalen Tür (agenten-zugriff/30, Nachtrag zu ADR 0024): in welcher Folge ihre Zeilen laufen und
 * wann ein Aufruf abbricht. Rein, damit der Adapter mit Pipe oder Socket und der Ersatz im Speicher dasselbe tun.
 *
 * - **Ohne `id`** (jede CLI bis 1.1): Aufrufe laufen nacheinander, die Antworten kommen in der Reihenfolge der Anfragen.
 * - **Mit `id`** (ab 1.2): Aufrufe laufen nebeneinander, jede Antwort trägt ihre `id` und kommt, sobald sie da ist. So
 *   kann ein langes Warten (agenten-zugriff/26) neben anderen Aufrufen auf einer Verbindung laufen.
 * - **`{ cancel: <id> }`** bricht den Aufruf mit dieser `id` ab und bekommt selbst keine Antwort. Der Aufruf antwortet
 *   noch, mit dem, was sein Handler dann sagt: Zu jeder `id` eines Aufrufs gehört genau eine Antwort.
 * - **Strom** (agenten-zugriff/38): Er läuft wie ein Aufruf mit `id`, schickt aber mehrere Zeilen, jede mit ihr. Die `id`
 *   ist erst nach seiner letzten Zeile wieder frei. `cancel` bestellt ihn ab; danach kommt nur noch diese letzte Zeile.
 *   Ohne `id` gibt es keinen Strom (`hasCallId`): Er hielte jeden späteren Aufruf der Verbindung auf. Mehr als
 *   `STREAMS_PER_CONNECTION` zugleich gibt es nicht (`too-many-streams`).
 * - **Ende der Verbindung:** Jeder offene Aufruf bricht ab, ein noch wartender beginnt nicht mehr.
 *
 * Verträglich: Eine ältere App liest `id` nicht und antwortet ohne sie, in der Reihenfolge der Anfragen. Ein Client
 * schickt darum erst dann mehrere Aufrufe oder ein `cancel` über eine Verbindung, wenn eine Antwort eine `id` trug;
 * bis dahin gilt eine Verbindung je Aufruf, und Schließen bricht ab (so macht es `agentDoorClient` heute immer).
 */
import * as v from 'valibot'
import { heldBy, isAsyncIterable } from '../util/async-iterable'
import { refusedReply } from './door-frames'

/** So lange wartet der Client auf eine Antwort, über die längste Wartezeit der Operation hinaus. */
const ANSWER_WITHIN_MS = 30_000

/** Die Frist des Clients: immer länger, als die Operation selbst warten darf (`longestWaitMs`). */
export const doorAnswerWithin = (longestWaitMs = 0, spareMs = ANSWER_WITHIN_MS): number => longestWaitMs + spareMs

const callId = v.pipe(v.number(), v.safeInteger(), v.minValue(1))
const numbered = v.object({ id: callId })
const cancelling = v.object({ cancel: callId })

/**
 * So viele Ströme hält eine Verbindung zugleich offen; der nächste bekommt `too-many-streams`. Ein Startwert: Jeder
 * hält bis zu 1 MiB ungelesener Änderungen (`STREAM_BUFFER_BYTES`) und eine fertige Zeile, solange niemand liest.
 */
export const STREAMS_PER_CONNECTION = 64

/** Trägt der Rahmen eine `id`? Nur dann kann er einen Strom abonnieren. */
export const hasCallId = (frame: unknown): boolean => v.is(numbered, frame)

/** Die Antwort auf eine Zeile: eine Zeile, oder bei einem Strom mehrere. */
type Replies = object | AsyncIterable<object>

/** Was die Tür mit einer Zeile tut; `signal` bricht ab, wenn niemand mehr auf die Antwort wartet. */
type Answer = (frame: unknown, signal: AbortSignal) => Promise<Replies>

interface DoorConnection {
  /** Die Antwort auf eine Zeile, oder `undefined`, wenn sie keine bekommt. */
  receive(frame: unknown): Promise<Replies | undefined>
  /** Die Gegenseite ist weg. */
  closed(): void
}

export function doorConnection(answer: Answer): DoorConnection {
  const ended = new AbortController()
  const running = new Map<number, AbortController>()
  let streams = 0
  let queue: Promise<unknown> = Promise.resolve()

  function inOrder(frame: unknown): Promise<Replies | undefined> {
    const answered = queue.then(() => (ended.signal.aborted ? undefined : answer(frame, ended.signal)))
    queue = answered.catch(() => undefined)
    return answered
  }

  /** Die Zeilen eines Stroms mit ihrer `id`; sie bleibt vergeben, bis die letzte abgeholt ist. */
  async function* numberedLines(id: number, lines: AsyncIterable<object>): AsyncGenerator<object> {
    try {
      for await (const line of lines) yield { ...line, id }
    } finally {
      streams -= 1
      running.delete(id)
    }
  }

  async function sideBySide(id: number, frame: unknown): Promise<Replies> {
    // Dieselbe `id` läuft schon: Eine Antwort mit ihr gälte dem ersten Aufruf, darum kommt der Grund ohne `id`.
    if (running.has(id)) return refusedReply('invalid-input')
    const call = new AbortController()
    running.set(id, call)
    let streaming = false
    try {
      const replies = await answer(frame, call.signal)
      if (!isAsyncIterable<object>(replies)) return { ...replies, id }
      if (streams >= STREAMS_PER_CONNECTION) {
        // Er ist schon abonniert; der Abbruch meldet ihn gleich wieder ab.
        call.abort()
        return { ...refusedReply('too-many-streams'), id }
      }
      streaming = true
      streams += 1
      return heldBy(numberedLines(id, replies), replies)
    } finally {
      if (!streaming) running.delete(id)
    }
  }

  return {
    async receive(frame) {
      if (ended.signal.aborted) return undefined
      const cancel = v.safeParse(cancelling, frame)
      if (cancel.success) {
        running.get(cancel.output.cancel)?.abort()
        return undefined
      }
      const call = v.safeParse(numbered, frame)
      return call.success ? sideBySide(call.output.id, frame) : inOrder(frame)
    },
    closed() {
      ended.abort()
      for (const call of running.values()) call.abort()
    }
  }
}
