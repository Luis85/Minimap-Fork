/**
 * Adapter „Eingabe am Terminal“ (agenten-zugriff/46): stdin der CLI, solange es ein Terminal ist.
 *
 * Gelesen wird zeilenweise, wie das Terminal es ab Werk tut: Echo, Löschtaste, Strg+C und Strg+Z bleiben Sache des
 * Systems. Eine angefangene Zeile hält das Terminal dabei zurück. Um sie zu verwerfen, schaltet `discard` kurz auf einzelne
 * Zeichen um; nur in diesem Augenblick kommt Strg+C als Zeichen statt als Signal.
 *
 * Unter Windows ist zweierlei anders:
 * - Getipptes steht erst da, wenn jemand liest; bis dahin wartet es in der Konsole, und `discard` holt es ab. Endet das
 *   Lesen aber, während jemand tippt, verwirft libuv den Anfang seiner Zeile ohne Meldung. Darum gilt die Zeile danach
 *   als angefangen: Lieber einmal zu viel nachfragen, als mit dem Rest einer Zeile antworten.
 * - Strg+Z und Enter beenden die Eingabe. Node meldet dort kein Ende, sondern eine Zeile mit dem Zeichen. Strg+D ist
 *   ein Zeichen wie jedes andere.
 */
import type { ReadStream } from 'node:tty'
import type { PlatformId } from '../ports/host-platform'
import type { TerminalInput } from '../ports/terminal-input'
import { boundedLines } from './bounded-lines'
import type { TerminalMode } from './terminal-mode'

/** So lange sammelt `discard`, was schon getippt ist. */
const DISCARD_MS = 50
/** Länger ist keine Antwort. */
const LINE_MAX = 1_024

const INTERRUPT = '\x03'
/** Strg+Z am Anfang einer Zeile, das Ende der Eingabe unter Windows. */
const WINDOWS_END = '\x1a'
/** Danach beginnt eine neue Zeile: Enter in beiden Betriebsarten und Strg+C. */
const LINE_OVER = ['\r', '\n', INTERRUPT]
/** Strg+D: außer unter Windows schließt es keine Zeile ab und fängt keine an. */
const END = '\x04'

type Stdin = Pick<ReadStream, 'on' | 'off' | 'pause' | 'resume' | 'setEncoding'>

/** `mode`: dieselbe wie für das Menü am selben Terminal. */
export function terminalInput(stdin: Stdin, system: PlatformId, mode: TerminalMode): TerminalInput {
  const windows = system === 'win32'
  let over = false
  /**
   * Eine Zeile ist angefangen, vielleicht auch nur unter Windows verloren gegangen. Das gilt über Fragen hinweg, bis ihr
   * Ende zu sehen war: Auch nach mehreren Fragen, die zugingen, gehört ihr Rest zu keiner Antwort.
   */
  let begun = false
  stdin.setEncoding('utf8')
  // Ein geschlossenes Terminal meldet einen Lesefehler; ohne Zuhörer wäre er eine Ausnahme.
  for (const event of ['end', 'error', 'close']) stdin.on(event, () => void (over = true))

  return {
    async discard(interrupt) {
      if (over) return 'ended'
      const swallow = (chunk: string): void => {
        for (const character of chunk) {
          if (character === INTERRUPT) interrupt()
          if (windows || character !== END) begun = !LINE_OVER.includes(character)
        }
      }
      stdin.on('data', swallow)
      mode.keys()
      stdin.resume()
      await new Promise((resolve) => setTimeout(resolve, DISCARD_MS))
      // Nach dem nächsten Lesen: Ein aufgehaltener Prozess holte sonst nicht alles ab.
      await new Promise((resolve) => setImmediate(resolve))
      stdin.pause()
      stdin.off('data', swallow)
      mode.release()
      if (over) return 'ended'
      return begun ? 'half-line' : 'nothing'
    },

    lines({ line, end }) {
      let done = false
      /** Eine Zeile ist eben ganz angekommen: Wer jetzt aufhört, schneidet keine ab. */
      let between = false
      const dispose = (): void => {
        if (done) return
        done = true
        if (windows && !between) begun = true
        stdin.pause()
        stdin.off('data', read).off('end', ended).off('error', ended)
      }
      // Kommen mehrere Zeilen auf einmal, zählt nach dem Abmelden keine mehr.
      const split = boundedLines(LINE_MAX, (text) => {
        if (done) return
        if (windows && text.startsWith(WINDOWS_END)) return ended()
        between = true
        line(text)
        between = false
      })
      const read = (chunk: string): void => {
        // Vor den Zeilen: Wer in einer aufhört, soll schon wissen, ob danach etwas angefangen ist.
        begun = !chunk.endsWith('\n')
        split(chunk)
      }
      const ended = (): void => {
        over = true
        dispose()
        end()
      }
      mode.lines()
      stdin.on('data', read).on('end', ended).on('error', ended)
      stdin.resume()
      return { dispose }
    }
  }
}
