/** Der Prozess, den `native-history-crash.test.ts` mitten im Schreiben beendet: eine Antwort, die nicht aufhört. */
import { join } from 'node:path'
import { createAppData } from '@src/main/adapters/app-data'
import { jsonNativeHistory } from '@src/main/adapters/app-data/native-history'
import { answer, chat } from './native-history.testutil'

export const historyIn = (folder: string, now?: () => number) =>
  jsonNativeHistory(
    createAppData((file) => join(folder, file)),
    undefined,
    now
  )

/** Meldet jede bestätigte Sicherung mit ihrer Nummer. Jede fünfte schreibt alles. */
export function stream(folder: string): void {
  const entries = [chat(0, 5, 'x'.repeat(20_000)), chat(1, 5, 'y'.repeat(20_000))]
  let time = 0
  const history = historyIn(folder, () => (time += 1))
  history.replace(entries)
  for (let count = 1; ; count += 1) {
    const entry = entries[count % 2]!
    answer(entry, String(count))
    const saved = history.replace(entries, count % 5 ? new Set([entry]) : undefined)
    if ('value' in saved) process.stdout.write(`${count}\n`)
  }
}
