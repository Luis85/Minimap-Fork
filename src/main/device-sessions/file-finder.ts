/**
 * Dateinamen für die Suche vom Handy (remote-control/246). Je Projekt steht ein Index im Speicher, solange jemand sucht: Er
 * entsteht mit der ersten Suche und verschwindet nach einer Minute Ruhe, danach stimmt er wieder mit der Platte überein.
 */
import type { AbsolutePath } from '../../shared/brands'
import { FileIndex, type FileHitResult } from '../../shared/search/file-index'
import type { MentionPlaces } from '../ports/mention-places'

/** So lange bleibt der Index nach der letzten Suche. */
const IDLE_MS = 60_000
/** So lange wartet eine Suche auf Dateien, die gerade noch gelesen werden; danach nennt sie, was es bis dahin gibt. */
const PATIENCE_MS = 150

interface Held {
  index: FileIndex
  done: boolean
  reading: Promise<void>
  stop: AbortController
  timer: ReturnType<typeof setTimeout> | undefined
}

export type FileFinder = ReturnType<typeof fileFinder>

export function fileFinder(files: MentionPlaces['files']) {
  const held = new Map<AbsolutePath, Held>()

  function drop(root: AbsolutePath, one: Held): void {
    clearTimeout(one.timer)
    one.stop.abort()
    if (held.get(root) === one) held.delete(root)
  }
  function begin(root: AbsolutePath): Held {
    const index = new FileIndex()
    const stop = new AbortController()
    const one: Held = { index, done: false, reading: Promise.resolve(), stop, timer: undefined }
    one.reading = files(root, (chunk) => index.add(chunk.files), stop.signal).then(
      () => void (one.done = true),
      // Nicht lesbar: Die nächste Suche versucht es neu.
      () => drop(root, one)
    )
    held.set(root, one)
    return one
  }

  return {
    async find(root: AbsolutePath, query: string): Promise<FileHitResult & { pending: boolean }> {
      const one = held.get(root) ?? begin(root)
      clearTimeout(one.timer)
      one.timer = setTimeout(() => drop(root, one), IDLE_MS)
      one.timer.unref()
      let late: ReturnType<typeof setTimeout> | undefined
      if (!one.done)
        await Promise.race([one.reading, new Promise<void>((resolve) => (late = setTimeout(resolve, PATIENCE_MS)))])
      clearTimeout(late)
      // Ohne Warten dazwischen: Eine andere Suche im selben Projekt setzt ihre eigene Eingabe.
      one.index.setQuery(query)
      return { ...one.index.result(), pending: !one.done && !one.stop.signal.aborted }
    },
    dispose(): void {
      for (const [root, one] of held) drop(root, one)
    }
  }
}
