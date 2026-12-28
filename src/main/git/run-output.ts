/**
 * Die Ausgabe eines sichtbaren Laufs, von Beginn an und fortlaufend, ohne Fenster lesbar (git/10). Wer später kommt,
 * bekommt zuerst, was schon da war.
 */
import type { Disposable } from '../ports/disposable'

/** So viele Zeichen bleiben je Lauf; darüber fällt der Anfang weg, und `from` nennt, ab wo der Text gilt. */
const KEPT_CHARS = 1_000_000

/** Was bis jetzt ausgegeben wurde; `from` ist 0, solange der Anfang noch da ist. */
export interface OutputSoFar {
  from: number
  text: string
}

export function createRunOutput(kept = KEPT_CHARS) {
  const listeners = new Set<(data: string) => void>()
  let from = 0
  let text = ''
  return {
    push(data: string): void {
      text += data
      if (text.length > kept) {
        from += text.length - kept
        text = text.slice(-kept)
      }
      for (const listener of [...listeners]) listener(data)
    },
    follow(listener: (data: string) => void): Disposable & { output: OutputSoFar } {
      listeners.add(listener)
      return { output: { from, text }, dispose: () => void listeners.delete(listener) }
    }
  }
}
