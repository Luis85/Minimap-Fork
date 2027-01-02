/** Was nach dem Senden geschieht, erfunden, für Rechner und Handy gleich: antworten, warten, sofort hinein, zurücknehmen, unterbrechen. */
import type { Aim } from './teile'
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
  aim?: Aim | undefined
  /** Halb geschriebene Rückmeldungen, je Clickdummy und Stelle. */
  marks?: Record<string, Record<string, string>> | undefined
}
/** „needs“: Der Agent ruht, aber eine Freigabe oder Entscheidung wartet auf den Nutzer. */
export type Stand = 'running' | 'needs' | 'rest'
export function useRun<Chat extends Running>(words: (typeof texts)['de'], is: (chat: Chat) => boolean, set: (chat: Chat, stand: Stand) => void) {
  const timers = new WeakMap<Running, number>()
  const rest = (chat: Chat) => set(chat, chat.asked || chat.messages.some((row) => row.kind === 'decision' && row.state === 'open') ? 'needs' : 'rest')
  const prototype = (chat: Chat, id: string | undefined) => chat.messages.find((row) => row.kind === 'prototype' && row.id === id)
  /** Kein Schritt läuft weiter, wenn der Lauf zu Ende ist. */
  function close(chat: Chat, state: 'done' | 'stopped'): void {
    for (const row of chat.messages) if (row.kind === 'work') for (const step of row.steps) if (step.state === 'running') step.state = state
  }
  function begin(chat: Chat): void {
    window.clearTimeout(timers.get(chat))
    set(chat, 'running')
    timers.set(chat, window.setTimeout(() => finish(chat), 3200))
  }
  function finish(chat: Chat): void {
    if (!is(chat)) return
    close(chat, 'done')
    chat.filled = Math.min(99, chat.filled + 3)
    // Auf Rückmeldung folgt die nächste Fassung, als eigene Karte.
    const revised = chat.messages.findLast((row) => row.kind === 'prototype' && row.state === 'noted' && !prototype(chat, `${row.id}+`) && !chat.waits.some(({ card }) => card === row.id))
    if (revised?.kind === 'prototype') chat.messages.push({ kind: 'answer', text: words.card.revised }, { ...revised, id: `${revised.id}+`, version: revised.version + 1, state: 'new' })
    else chat.messages.push({ kind: 'answer', text: words.work.reply })
    const next = chat.waits.shift()
    if (!next) return rest(chat)
    chat.messages.push(next)
    begin(chat)
  }
  return {
    begin,
    /** Von außen, über „An“: Dort sieht niemand die offene Freigabe, darum wartet die Nachricht, statt sie abzulehnen. */
    send(chat: Chat, row: Own, outside = false): void {
      const shown = row.carried?.notes?.length ? prototype(chat, row.card) : undefined
      if (shown?.kind === 'prototype') shown.state = 'noted'
      if (is(chat) || (outside && chat.asked)) return void chat.waits.push(row)
      if (chat.asked) {
        chat.messages.push({ kind: 'wake', text: words.ask.denied(chat.asked.what) })
        chat.asked = undefined
      }
      chat.messages.push(row)
      begin(chat)
    },
    /** Geht sofort in den laufenden Auftrag; ruht der Agent, beginnt er damit. */
    steer(chat: Chat, index: number): void {
      chat.messages.push(...chat.waits.splice(index, 1))
      if (!is(chat)) begin(chat)
    },
    withdraw: (chat: Chat, index: number): Own | undefined => chat.waits.splice(index, 1)[0],
    interrupt(chat: Chat): void {
      window.clearTimeout(timers.get(chat))
      close(chat, 'stopped')
      chat.messages.push({ kind: 'wake', text: words.work.stopped })
      rest(chat)
    },
    decide(chat: Chat, allowed: boolean): void {
      const what = chat.asked?.what ?? ''
      chat.asked = undefined
      chat.messages.push({ kind: 'wake', text: allowed ? words.ask.allowed(what) : words.ask.denied(what) })
      begin(chat)
    }
  }
}
