/** Liest einen Strom der Agenten-API im Test (workflow-board/71): jedes Element, sobald es da ist. */
import type { StreamElement } from '@src/main/agent-api'

export interface StreamReader {
  /** Alles, was schon kam. */
  readonly elements: StreamElement[]
  /** Das nächste Element; mit gestellter Zeit erst, wenn der Test sie weiterstellt. */
  next(): Promise<StreamElement>
  /** Bestellt ab und wartet das letzte Element ab. */
  stop(): Promise<void>
}

/** Abonniert mit `open` und liest von selbst weiter. */
export async function readStream(
  open: (signal: AbortSignal) => Promise<AsyncIterable<StreamElement> | { reason: string }>
): Promise<StreamReader> {
  const gone = new AbortController()
  const stream = await open(gone.signal)
  if ('reason' in stream) throw new Error(stream.reason)
  const elements: StreamElement[] = []
  let taken = 0
  let wake = (): void => undefined
  const reading = (async () => {
    for await (const element of stream) {
      elements.push(element)
      wake()
    }
  })()
  return {
    elements,
    async next() {
      while (elements.length <= taken) await new Promise<void>((resolve) => (wake = resolve))
      return elements[taken++]!
    },
    async stop() {
      gone.abort()
      await reading
    }
  }
}

/** Nur das erste Element, danach bestellt es ab: der Stand oder der Grund. */
export async function firstOf(
  open: (signal: AbortSignal) => Promise<AsyncIterable<StreamElement> | { reason: string }>
): Promise<StreamElement | { reason: string }> {
  const gone = new AbortController()
  try {
    const stream = await open(gone.signal)
    if ('reason' in stream) return stream
    for await (const element of stream) return element
    throw new Error('Der Strom endete ohne ein Element.')
  } finally {
    gone.abort()
  }
}
