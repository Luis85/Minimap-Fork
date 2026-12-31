/**
 * Die Betriebsart der Eingabe am Terminal (remote-control/517): ganze Zeilen, wie ab Werk, oder einzelne Tasten. Menü
 * (`terminal-screen.ts`) und Rückfrage (`terminal-input.ts`) teilen sich eine je Terminal: Folgt die Frage gleich auf
 * das Menü, bleiben es Tasten, bis sie Zeilen liest. Schaltet das Terminal zweimal um, ohne dass dazwischen jemand eine
 * Zeile liest, geht unter Windows die nächste Zeile verloren (am echten nachgesehen, mit Node 24 und 26).
 */
import type { ReadStream } from 'node:tty'

export interface TerminalMode {
  /** Ab jetzt einzelne Tasten. */
  keys(): void
  /** Ab jetzt ganze Zeilen, bevor jemand sie liest. */
  lines(): void
  /** Niemand liest mehr Tasten: wieder ganze Zeilen, sobald feststeht, dass nicht gleich der Nächste welche liest. */
  release(): void
}

export function terminalMode(
  stdin: Pick<ReadStream, 'setRawMode'>,
  /** Meldet `exit`: Endet der Prozess vorher, bekommt die Shell das Terminal trotzdem mit ganzen Zeilen zurück. */
  process: Pick<NodeJS.EventEmitter, 'on' | 'off'>
): TerminalMode {
  let raw = false
  let releasing: NodeJS.Immediate | undefined

  function keep(): void {
    if (!releasing) return
    clearImmediate(releasing)
    releasing = undefined
    process.off('exit', lines)
  }
  function lines(): void {
    keep()
    if (!raw) return
    raw = false
    stdin.setRawMode(false)
  }
  return {
    keys() {
      keep()
      if (raw) return
      raw = true
      stdin.setRawMode(true)
    },
    lines,
    release() {
      if (!raw || releasing) return
      releasing = setImmediate(lines)
      process.on('exit', lines)
    }
  }
}
