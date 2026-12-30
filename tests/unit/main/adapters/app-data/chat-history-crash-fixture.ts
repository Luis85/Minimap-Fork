/** Der Prozess, den `chat-history-crash.test.ts` mitten im Schreiben beendet: eine Antwort, die nicht aufhört. */
import { join } from 'node:path'
import { createAppData } from '@src/main/adapters/app-data'
import { chatFilesIn } from './chat-files.testutil'
import { chatHistory } from '@src/main/adapters/app-data/chat-history'
import { answer, chat } from './native-history.testutil'

export const historyIn = (folder: string, options?: Parameters<typeof chatHistory>[3]) =>
  chatHistory(
    createAppData((file) => join(folder, file)),
    chatFilesIn(folder),
    undefined,
    options
  )

/** Meldet jede bestätigte Sicherung mit ihrer Nummer. Dazwischen entstehen ständig neue ganze Fassungen. */
export async function stream(folder: string): Promise<void> {
  const entries = [chat(0, 45, 'x'.repeat(20_000)), chat(1, 45, 'y'.repeat(20_000))]
  let time = 0
  const history = historyIn(folder, { now: () => (time += 60_000) })
  history.load()
  for (const entry of entries) history.save(entry)
  for (let count = 1; ; count += 1) {
    const entry = entries[count % 2]!
    answer(entry, String(count).padEnd(count % 7 ? 0 : 90_000))
    if ('value' in history.save(entry)) process.stdout.write(`${count}\n`)
    await new Promise((resolve) => setImmediate(resolve))
  }
}
