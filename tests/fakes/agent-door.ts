/**
 * Ersatz für den Port „Lokale Tür“ (agenten-zugriff/16): Host und Client im Speicher. Eine Zeile geht wie über die
 * Pipe als JSON-Text hin und zurück; ohne offene Tür antwortet der Client `app-not-running`. `failOpen` lässt das
 * nächste Öffnen scheitern.
 *
 * Wie beim Adapter ist jede Frage eine eigene Verbindung (`doorConnection`), mit derselben Frist: Nach der Antwort,
 * nach der Frist und beim Abbruch schließt der Client sie, und ein offener Aufruf bricht ab (agenten-zugriff/30). Ein
 * Strom (agenten-zugriff/38) kommt Zeile für Zeile, die nächste erst, wenn der Leser sie holt. Schließt die Tür
 * (`dispose`), trennt sie jede offene Verbindung.
 */
import { doorAnswerWithin, doorConnection } from '../../src/shared/agent-api/door-connection'
import type { AgentDoorClosedReason } from '../../src/shared/agent-api/door-state'
import { doorStreamGoesOn } from '../../src/shared/agent-api/door-frames'
import { isAsyncIterable } from '../../src/shared/util/async-iterable'
import type {
  AgentDoorAnswer,
  AgentDoorClient,
  AgentDoorHost,
  AgentDoorStreamed,
  AgentDoorStreams
} from '../../src/main/ports/agent-api-door'

export interface MemoryAgentDoor {
  host: AgentDoorHost
  client: AgentDoorClient & AgentDoorStreams
  /** Ist die Tür gerade offen? */
  isOpen(): boolean
  failOpen: AgentDoorClosedReason | undefined
}

const asLine = (value: unknown): unknown => {
  try {
    return JSON.parse(JSON.stringify(value)) as unknown
  } catch {
    return undefined
  }
}

type Asked = Awaited<ReturnType<AgentDoorClient['ask']>>

/** Eine offene Tür mit ihren Verbindungen; `closing` trennt jede. */
interface OpenDoor {
  answer: AgentDoorAnswer
  address: string
  closing: AbortController
}

/** Die erste Zeile einer Antwort; mehr liest eine Frage nicht. */
async function firstLine(replies: object | undefined): Promise<unknown> {
  if (!isAsyncIterable<object>(replies)) return replies
  for await (const line of replies) return line
  return undefined
}

function exchange(
  { answer, closing }: OpenDoor,
  frame: object,
  { signal, longestWaitMs }: NonNullable<Parameters<AgentDoorClient['ask']>[1]>
): Promise<Asked> {
  if (signal?.aborted) return Promise.resolve({ reason: 'no-answer' })
  const gone = goneWith(signal, closing)
  const connection = doorConnection(answer)
  return new Promise((done) => {
    const finish = (asked: Asked) => {
      clearTimeout(timer)
      gone.removeEventListener('abort', given)
      connection.closed()
      done(asked)
    }
    const given = () => finish({ reason: 'no-answer' })
    const timer = setTimeout(given, doorAnswerWithin(longestWaitMs))
    gone.addEventListener('abort', given, { once: true })
    connection
      .receive(asLine(frame))
      .then(firstLine)
      .then((reply) => finish({ reply: asLine(reply) }), given)
  })
}

/** Bricht ab, sobald der Leser oder die Tür es tut. */
const goneWith = (signal: AbortSignal | undefined, closing: AbortController): AbortSignal =>
  signal ? AbortSignal.any([signal, closing.signal]) : closing.signal

/** Die Zeilen einer Antwort der Reihe nach, bis zum Ende oder bis `gone`; auch eine einzelne Antwort ist eine Zeile. */
async function* linesUntil(gone: AbortSignal, asked: Promise<object | undefined>): AsyncGenerator<unknown> {
  const cut = new Promise<undefined>((resolve) =>
    gone.addEventListener('abort', () => resolve(undefined), { once: true })
  )
  const replies = await Promise.race([cut, asked])
  const lines = isAsyncIterable<object>(replies) ? replies[Symbol.asyncIterator]() : [replies].values()
  while (!gone.aborted) {
    const next = await Promise.race([cut, lines.next()])
    if (gone.aborted || !next || next.done) return
    yield next.value
  }
}

/** Ein Strom über eine eigene Verbindung; der Abbruch des Lesers beendet ihn still, das Ende der Tür mit `no-answer`. */
async function* streamed(
  { answer, closing }: OpenDoor,
  frame: object,
  signal: AbortSignal | undefined
): AsyncGenerator<AgentDoorStreamed> {
  if (signal?.aborted) return
  const connection = doorConnection(answer)
  try {
    const asked = connection.receive(asLine({ ...frame, id: 1 }))
    for await (const line of linesUntil(goneWith(signal, closing), asked)) {
      const reply = asLine(line)
      yield { reply }
      if (!doorStreamGoesOn(reply)) return
    }
    if (!signal?.aborted) yield { reason: 'no-answer' }
  } finally {
    connection.closed()
  }
}

async function* notRunning(): AsyncGenerator<AgentDoorStreamed> {
  yield { reason: 'app-not-running' }
}

/** `address`: die Adresse des Ersatzes, schon vor dem Öffnen bekannt wie beim Adapter. */
export function memoryAgentDoor(address = 'memory-door-1'): MemoryAgentDoor {
  let open: OpenDoor | undefined
  const door: MemoryAgentDoor = {
    failOpen: undefined,
    isOpen: () => open !== undefined,
    host: {
      address,
      async open(answer) {
        if (door.failOpen) return { reason: door.failOpen }
        const mine = { answer, address, closing: new AbortController() }
        open = mine
        return {
          address: mine.address,
          dispose() {
            if (open === mine) open = undefined
            mine.closing.abort()
          }
        }
      }
    },
    client: {
      ask: (frame, options = {}) =>
        open ? exchange(open, frame, options) : Promise.resolve({ reason: 'app-not-running' }),
      subscribe: (frame, { signal } = {}) => (open ? streamed(open, frame, signal) : notRunning())
    }
  }
  return door
}
