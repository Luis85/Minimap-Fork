/**
 * Eine Quelle für einen Strom der Agenten-API im Speicher (agenten-zugriff/38): ein Zähler, passend zu `demo.follow`
 * aus `tests/support/agent-api-example.ts`. `add` ändert ihn und meldet es, `subscribers` nennt, wie viele gerade
 * zuhören. `reading` hält das Lesen der Momentaufnahme auf, nachdem ihr Stand feststeht.
 */
import type { StreamSource } from '../../src/main/agent-api'

export interface CounterStream extends StreamSource<{ count: number }, { added: number; note?: string | undefined }> {
  add(added: number, note?: string): void
  subscribers(): number
  /** Wie oft die Momentaufnahme gelesen wurde. */
  reads(): number
  reading: Promise<void> | undefined
}

export function counterStream(): CounterStream {
  const listeners = new Set<Parameters<CounterStream['subscribe']>[0]>()
  let seq = 0
  let count = 0
  let reads = 0
  const stream: CounterStream = {
    reading: undefined,
    subscribers: () => listeners.size,
    reads: () => reads,
    add(added, note) {
      seq += 1
      count += added
      const change = { seq, value: { added, ...(note !== undefined && { note }) } }
      for (const listener of [...listeners]) listener(change)
    },
    async snapshot() {
      reads += 1
      const now = { seq, value: { count } }
      await stream.reading
      return now
    },
    subscribe(listener) {
      // Je Anmeldung ein eigener Eintrag, auch für dieselbe Funktion.
      const entry: typeof listener = (change) => listener(change)
      listeners.add(entry)
      return { dispose: () => void listeners.delete(entry) }
    }
  }
  return stream
}
