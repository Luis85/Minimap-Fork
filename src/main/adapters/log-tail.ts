/**
 * Adapter „Protokoll mitlesen“ (remote-control/482): folgt `main.log`, wie `diagnostics/logger.ts` sie schreibt.
 *
 * Gelesen wird die Datei und nicht die Leitung zum Kern: Der schreibt dort synchron, und ein angehaltenes Terminal hielte
 * mit der Zeit den ganzen Server an. So merkt er vom Mitlesen nichts. Zwischen zwei Blicken bleibt die Datei zu, damit
 * das Umbenennen unter Windows nicht daran scheitert.
 */
import { open } from 'node:fs/promises'
import type { Disposable } from '../ports/disposable'
import type { LogTail } from '../ports/log-tail'

const LOOK_EVERY_MS = 500
/** So viel vom Ende steht am Anfang da. */
export const FIRST_BYTES = 64 * 1024
/** Mehr liest ein Blick nicht; der nächste liest weiter. */
const MOST_BYTES = 1024 * 1024

const previousOf = (file: string): string => file.replace(/\.log$/u, '.previous.log')

/** Die ganzen Zeilen ab `from` und wo die nächste beginnt; `size`: wie groß die Datei gerade ist. */
export async function readFrom(file: string, from: (size: number) => number) {
  const handle = await open(file, 'r')
  try {
    const { size } = await handle.stat()
    const start = from(size)
    const wanted = Math.min(Math.max(size - start, 0), MOST_BYTES)
    const { buffer, bytesRead } = await handle.read(Buffer.alloc(wanted), 0, wanted, start)
    // Nur ganze Zeilen: Der Rest einer halben kommt beim nächsten Blick, und kein Zeichen wird zerschnitten.
    const end = buffer.subarray(0, bytesRead).lastIndexOf(0x0a) + 1
    return { size, next: start + end, lines: buffer.toString('utf8', 0, end).split('\n').slice(0, -1) }
  } finally {
    await handle.close()
  }
}

/** Blickt immer wieder nach, bis zum Abmelden; danach meldet auch ein laufender Blick nichts mehr. */
export function following(
  look: (tell: (lines: readonly string[]) => void) => Promise<void>,
  onLine: (line: string) => void,
  lookEveryMs = LOOK_EVERY_MS
): Disposable {
  let stopped = false
  let timer: ReturnType<typeof setTimeout> | undefined
  function tell(lines: readonly string[]): void {
    for (const line of lines) if (!stopped) onLine(line)
  }
  async function follow(): Promise<void> {
    // Fehlt die Datei oder ist sie gerade nicht lesbar, sieht der nächste Blick wieder nach.
    await look(tell).catch(() => {})
    if (!stopped) timer = setTimeout(() => void follow(), lookEveryMs)
  }
  void follow()
  return {
    dispose() {
      stopped = true
      clearTimeout(timer)
    }
  }
}

export function logTail(lookEveryMs?: number): LogTail {
  return (file, onLine) => {
    let at: number | undefined

    async function look(tell: (lines: readonly string[]) => void): Promise<void> {
      const begun = at
      if (begun === undefined) {
        const first = await readFrom(file, (size) => Math.max(size - FIRST_BYTES, 0))
        at = first.next
        return tell(first.lines)
      }
      const read = await readFrom(file, () => begun)
      if (read.size >= begun) {
        at = read.next
        return tell(read.lines)
      }
      // Das Protokoll begann neu: erst der Rest der vorigen Datei, dann die neue von vorn.
      at = 0
      const rest = await readFrom(previousOf(file), () => begun).catch(() => undefined)
      tell(rest?.lines ?? [])
    }
    return following(look, onLine, lookEveryMs)
  }
}
