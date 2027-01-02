/**
 * Folgt dem Journal der Ereignisse von außen (remote-control/516), wie `adapters/log-tail.ts` dem Protokoll: vom Ende der
 * neuesten Datei an und danach über den Wechsel in die nächste hinweg (neuer Tag, voller Teil). Nur lesend.
 */
import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import type { LogTail } from '../../ports/log-tail'
import { FIRST_BYTES, following, readFrom } from '../log-tail'
import { byAge, fileName, journalFile, type JournalFile } from './files'

/** Wie ein `LogTail`, nur nennt der Aufrufer statt der Datei den Ordner des Journals. */
export function eventTail(lookEveryMs?: number): LogTail {
  return (folder, onLine) => {
    let current: { file: JournalFile; next: number } | undefined

    async function look(tell: (lines: readonly string[]) => void): Promise<void> {
      // Erst die Liste, dann lesen: Steht darin schon eine neuere Datei, ist die bisherige fertig geschrieben.
      const files = (await readdir(folder)).flatMap((name) => journalFile(name) ?? []).sort(byAge)
      if (!current) {
        const newest = files.at(-1)
        if (!newest) return
        const first = await readFrom(join(folder, fileName(newest)), (size) => Math.max(size - FIRST_BYTES, 0))
        current = { file: newest, next: first.next }
        return tell(first.lines)
      }
      const { file, next } = current
      const read = await readFrom(join(folder, fileName(file)), () => next)
      current.next = read.next
      tell(read.lines)
      const newer = files.find((other) => byAge(other, file) > 0)
      if (newer && read.lines.length === 0) current = { file: newer, next: 0 }
    }
    return following(look, onLine, lookEveryMs)
  }
}
