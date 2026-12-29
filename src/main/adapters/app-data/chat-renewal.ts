/**
 * Fasst lange Enden wieder zu einem ganzen Chat zusammen (remote-control/375), über alle Chats immer nur einen zugleich:
 * Mehrere große Texte lägen sonst zusammen im Speicher, und die Platte bremste die Enden. Gelingt es nicht, geht nichts
 * verloren; der nächste Anlauf folgt mit wachsendem Abstand.
 */
import type { Logger } from '../../ports/logger'
import type { ChatWriter } from './chat-writer'

const FIRST_PAUSE_MS = 10_000
const LONGEST_PAUSE_MS = 10 * 60_000

export function chatRenewal(now: () => number, log?: Pick<Logger, 'error'>) {
  const due = new Set<ChatWriter>()
  const failed = new WeakMap<ChatWriter, { pause: number; until: number }>()
  let isBusy = false

  async function work(): Promise<void> {
    isBusy = true
    for (const writer of due) {
      due.delete(writer)
      // Inzwischen kann ein Lauf begonnen haben; nach ihm meldet er sich wieder.
      if (!writer.isDue()) continue
      const isRenewed = await writer.renew().catch((error: unknown) => {
        log?.error('native-chats.renew', error)
        return false
      })
      if (isRenewed) {
        failed.delete(writer)
        continue
      }
      const before = failed.get(writer)
      if (!before) log?.error('native-chats.renew', 'storage')
      const pause = before ? Math.min(before.pause * 2, LONGEST_PAUSE_MS) : FIRST_PAUSE_MS
      failed.set(writer, { pause, until: now() + pause })
    }
    isBusy = false
  }

  /** Nach jeder Sicherung. */
  return (writer: ChatWriter): void => {
    if (!writer.isDue() || now() < (failed.get(writer)?.until ?? 0)) return
    due.add(writer)
    if (!isBusy) void work()
  }
}
