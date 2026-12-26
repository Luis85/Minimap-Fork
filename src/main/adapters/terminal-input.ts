/**
 * Adapter „Eingabe am Terminal“ (agenten-zugriff/46): stdin der CLI, solange es ein Terminal ist.
 *
 * Gelesen wird zeilenweise, wie das Terminal es ab Werk tut: Echo, Löschtaste, Strg+C und Strg+Z bleiben Sache des
 * Systems. Eine angefangene Zeile hält das Terminal dabei zurück. Um sie zu verwerfen, schaltet `discard` kurz auf einzelne
 * Zeichen um; nur in diesem Augenblick kommt Strg+C als Zeichen statt als Signal.
 */
import type { ReadStream } from 'node:tty'
import type { TerminalInput } from '../ports/terminal-input'
import { boundedLines } from './bounded-lines'

/** So lange sammelt `discard`, was schon getippt ist. */
const DISCARD_MS = 50
/** Länger ist keine Antwort. */
const LINE_MAX = 1_024

const INTERRUPT = '\x03'
/** Danach beginnt eine neue Zeile: Enter in beiden Betriebsarten, Strg+C und Strg+D. */
const LINE_OVER = ['\r', '\n', INTERRUPT, '\x04']

type Stdin = Pick<ReadStream, 'on' | 'off' | 'pause' | 'resume' | 'setEncoding' | 'setRawMode'>

export function terminalInput(stdin: Stdin): TerminalInput {
  let over = false
  stdin.setEncoding('utf8')
  // Ein geschlossenes Terminal meldet einen Lesefehler; ohne Zuhörer wäre er eine Ausnahme.
  for (const event of ['end', 'error', 'close']) stdin.on(event, () => void (over = true))

  return {
    async discard(interrupt) {
      if (over) return 'ended'
      let typed = ''
      const swallow = (chunk: string): void => {
        typed = `${typed}${chunk}`.slice(-1)
        for (const character of chunk) if (character === INTERRUPT) interrupt()
      }
      stdin.on('data', swallow)
      stdin.setRawMode(true)
      stdin.resume()
      await new Promise((resolve) => setTimeout(resolve, DISCARD_MS))
      // Nach dem nächsten Lesen: Ein aufgehaltener Prozess holte sonst nicht alles ab.
      await new Promise((resolve) => setImmediate(resolve))
      stdin.pause()
      stdin.off('data', swallow)
      stdin.setRawMode(false)
      if (over) return 'ended'
      return typed === '' || LINE_OVER.includes(typed) ? 'nothing' : 'half-line'
    },

    lines({ line, end }) {
      let done = false
      const dispose = (): void => {
        if (done) return
        done = true
        stdin.pause()
        stdin.off('data', read).off('end', ended).off('error', ended)
      }
      // Kommen mehrere Zeilen auf einmal, zählt nach dem Abmelden keine mehr.
      const read = boundedLines(LINE_MAX, (text) => void (done || line(text)))
      const ended = (): void => {
        dispose()
        end()
      }
      stdin.on('data', read).on('end', ended).on('error', ended)
      stdin.resume()
      return { dispose }
    }
  }
}
