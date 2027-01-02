/** Was nach dem Senden geschieht, erfunden, für Rechner und Handy gleich: antworten, warten, sofort hinein, zurücknehmen, unterbrechen. */
import type { texts } from './texte'
import type { Row } from './Verlauf.vue'

export type Own = Extract<Row, { kind: 'own' }>
export interface Running {
  messages: Row[]
  /** Nachrichten, die auf das Ende des Laufs warten. */
  waits: Own[]
  filled: number
  /** Worauf der Agent gerade wartet. */
  asked?: { text: string; what: string } | undefined
}
export function useRun<Chat extends Running>(words: (typeof texts)['de'], is: (chat: Chat) => boolean, set: (chat: Chat, running: boolean) => void) {
  const timers = new WeakMap<Running, number>()
  function begin(chat: Chat): void {
    window.clearTimeout(timers.get(chat))
    set(chat, true)
    timers.set(chat, window.setTimeout(() => finish(chat), 3200))
  }
  function finish(chat: Chat): void {
    if (!is(chat)) return
    chat.filled = Math.min(99, chat.filled + 3)
    // Auf Rückmeldung folgt die nächste Fassung, als eigene Karte.
    const revised = chat.messages.findLast((row) => row.kind === 'prototype')
    const noted = chat.messages.findLast((row) => row.kind === 'own')?.carried?.notes?.length
    if (revised?.kind === 'prototype' && revised.state === 'noted' && noted)
      chat.messages.push({ kind: 'answer', text: words.card.revised }, { ...revised, id: `${revised.id}+`, version: revised.version + 1, state: 'new' })
    else chat.messages.push({ kind: 'answer', text: words.work.reply })
    const next = chat.waits.shift()
    if (!next) return set(chat, false)
    chat.messages.push(next)
    begin(chat)
  }
  return {
    begin,
    send(chat: Chat, row: Own): void {
      const shown = row.carried?.notes?.length ? chat.messages.findLast((one) => one.kind === 'prototype') : undefined
      if (shown?.kind === 'prototype') shown.state = 'noted'
      if (is(chat)) return void chat.waits.push(row)
      chat.asked = undefined
      chat.messages.push(row)
      begin(chat)
    },
    /** Geht sofort in den laufenden Auftrag. */
    steer(chat: Chat, index: number): void {
      chat.messages.push(...chat.waits.splice(index, 1))
    },
    withdraw: (chat: Chat, index: number): Own | undefined => chat.waits.splice(index, 1)[0],
    interrupt(chat: Chat): void {
      window.clearTimeout(timers.get(chat))
      chat.messages.push({ kind: 'wake', text: words.work.stopped })
      set(chat, false)
    },
    decide(chat: Chat, allowed: boolean): void {
      const what = chat.asked?.what ?? ''
      chat.asked = undefined
      chat.messages.push({ kind: 'wake', text: allowed ? words.ask.allowed(what) : words.ask.denied(what) })
      begin(chat)
    }
  }
}
