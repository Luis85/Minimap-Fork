/**
 * Teil des JSONL-Lesers: ein Transkript fortlaufend lesen, für `followEndings`
 * und `followStarts`. Transkripte werden groß; jeder Aufruf liest nur, was seit
 * dem letzten dazukam, immer bis hinter eine ganze Zeile.
 */
import { open, type FileHandle } from 'node:fs/promises'

const CHUNK_BYTES = 1024 * 1024

/**
 * Nur die ganzen Zeilen, in denen eine der Zeichenfolgen steht, gesucht in den Bytes (remote-control/350): Fast keine
 * Zeile ist eine solche, und beim ersten Lesen kostet das Umwandeln in Text am meisten.
 */
export function linesWith(bytes: Buffer, marks: readonly string[]): string {
  const hits = marks.map((mark) => bytes.indexOf(mark))
  let text = ''
  for (;;) {
    const hit = Math.min(...hits.map((at) => (at < 0 ? Infinity : at)))
    if (hit === Infinity) return text
    const end = bytes.indexOf('\n', hit)
    const next = end < 0 ? bytes.length : end + 1
    text += bytes.toString('utf8', bytes.lastIndexOf('\n', hit) + 1, next)
    marks.forEach((mark, index) => {
      if (hits[index]! >= 0 && hits[index]! < next) hits[index] = bytes.indexOf(mark, next)
    })
  }
}

/**
 * Gibt die ganzen Zeilen zwischen `offset` und `size` stückweise an `take` und
 * liefert die Stelle hinter der letzten ganzen Zeile. Auch für Leser, die ihre
 * Stelle selbst speichern (kosten/02). Mit `marks` kommen nur Zeilen an, die `linesWith` findet.
 */
export async function readWholeLines(
  handle: FileHandle,
  start: number,
  size: number,
  take: (text: string) => void,
  marks?: readonly string[]
): Promise<number> {
  let offset = start
  let length = CHUNK_BYTES
  while (offset < size) {
    const buffer = Buffer.alloc(Math.min(length, size - offset))
    const { bytesRead } = await handle.read(buffer, 0, buffer.length, offset)
    const end = buffer.subarray(0, bytesRead).lastIndexOf('\n') + 1
    if (end) {
      take(marks ? linesWith(buffer.subarray(0, end), marks) : buffer.toString('utf8', 0, end))
      offset += end
      length = CHUNK_BYTES
    } else if (bytesRead === buffer.length && offset + bytesRead < size) {
      // Die Zeile ist länger als der Ausschnitt.
      length *= 2
      // Auch, wenn die Datei während des Lesens kürzer wurde.
    } else break
  }
  return offset
}

/** Was ein Leser mit den Zeilen macht. */
interface LineFollower<T> {
  /** Nur Zeilen, in denen eine dieser Zeichenfolgen steht, kommen bei `take` an. */
  marks: readonly string[]
  /** Neue ganze Zeilen, bis hinter das letzte `\n`. */
  take(text: string): void
  /** Die Datei wurde kürzer: Alles Gemerkte gilt nicht mehr. */
  reset(): void
  /** Der Stand für den Aufrufer, als eigene Kopie. */
  snapshot(): T
}

/**
 * Jeder Aufruf der zurückgegebenen Funktion liest Neues und liefert den Stand.
 * Ist die Datei nicht lesbar, bleibt der bisherige Stand.
 */
export function followLines<T>(file: string, follower: LineFollower<T>): () => Promise<T> {
  /** So weit ist die Datei gelesen, immer bis hinter eine ganze Zeile. */
  let offset = 0

  async function readOn(): Promise<void> {
    const handle = await open(file, 'r')
    try {
      const { size } = await handle.stat()
      if (size < offset) {
        offset = 0
        follower.reset()
      }
      offset = await readWholeLines(handle, offset, size, (text) => follower.take(text), follower.marks)
    } finally {
      await handle.close()
    }
  }

  let reading = Promise.resolve()
  return () => {
    // Nacheinander, sonst läsen zwei Aufrufe dieselbe Stelle.
    reading = reading.then(readOn).catch(() => {})
    return reading.then(() => follower.snapshot())
  }
}
