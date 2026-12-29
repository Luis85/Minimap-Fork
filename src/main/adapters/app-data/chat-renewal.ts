/**
 * Fasst lange Enden wieder zu einem ganzen Chat zusammen (remote-control/375), über alle Chats immer nur einen zugleich:
 * Mehrere große Texte lägen sonst zusammen im Speicher, und die Platte bremste die Enden. Gelingt es nicht, geht nichts
 * verloren; der nächste Anlauf folgt mit wachsendem Abstand.
 */
import type { Logger } from '../../ports/logger'
import type { ChatWriter } from './chat-writer'
import { growingPause, type GrowingPause } from './growing-pause'

export function chatRenewal(now: () => number, log?: Pick<Logger, 'error'>) {
  const due = new Set<ChatWriter>()
  const failed = new WeakMap<ChatWriter, GrowingPause>()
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
      const pause = failed.get(writer) ?? growingPause(now)
      failed.set(writer, pause)
      if (pause.failed()) log?.error('native-chats.renew', 'storage')
    }
    isBusy = false
  }

  /** Nach jeder Sicherung. */
  return (writer: ChatWriter): void => {
    if (!writer.isDue() || failed.get(writer)?.isOver() === false) return
    due.add(writer)
    if (!isBusy) void work()
  }
}
