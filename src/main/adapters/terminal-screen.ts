/**
 * Adapter „Bildschirm am Terminal“ (remote-control/482): der zweite Bildschirm des Terminals, einzelne Tasten und das
 * Zeichnen. Ohne Bibliothek: Gebraucht werden eine Handvoll Steuerfolgen, die jedes Terminal seit Windows 10 kennt.
 *
 * - Das Terminal bricht nicht selbst um (`?7l`): Zu lange Zeilen schneidet es ab, auch bei breiten Zeichen.
 * - Endet der Prozess, während die Ansicht offen ist, stellt `exit` das Terminal zurück. Nach SIGKILL hilft `reset`.
 */
import type { ReadStream, WriteStream } from 'node:tty'
import type { ScreenKey, ScreenLine, TerminalScreen } from '../ports/terminal-screen'
import type { TerminalMode } from './terminal-mode'

/** So lange sammelt sich, was sich ändert: Eine Flut von Meldungen zeichnet höchstens 20-mal je Sekunde. */
const DRAW_WITHIN_MS = 50

const ENTER_SCREEN = '\x1b[?1049h\x1b[?25l\x1b[?7l'
const LEAVE_SCREEN = '\x1b[?7h\x1b[?25h\x1b[?1049l'

const TONES: Record<NonNullable<ScreenLine['tone']>, string> = {
  title: '\x1b[1m',
  selected: '\x1b[7m',
  quiet: '\x1b[2m',
  warn: '\x1b[33m',
  error: '\x1b[31m'
}

const KEYS: Readonly<Record<string, ScreenKey>> = {
  '\x1b[A': 'up',
  '\x1bOA': 'up',
  '\x1b[B': 'down',
  '\x1bOB': 'down',
  '\x1b[C': 'enter',
  '\x1bOC': 'enter',
  '\x1b[D': 'back',
  '\x1bOD': 'back',
  '\x1b[5~': 'page-up',
  '\x1b[6~': 'page-down',
  '\x1b[H': 'home',
  '\x1bOH': 'home',
  '\x1b[1~': 'home',
  '\x1b[F': 'end',
  '\x1bOF': 'end',
  '\x1b[4~': 'end',
  '\r': 'enter',
  '\n': 'enter',
  '\x1b': 'back',
  '\x7f': 'back',
  '\b': 'back',
  '\x03': 'interrupt'
}

/** Eine Folge des Terminals oder ein Zeichen. */
// oxlint-disable-next-line no-control-regex
const PRESSED = /\x1b\[[\d;?]*[A-Za-z~]|\x1bO[A-Z]|[\s\S]/gu

/** Die Tasten eines gelesenen Stücks; unbekannte Folgen und Steuerzeichen fallen weg. */
export function keysOf(chunk: string): ScreenKey[] {
  return (chunk.match(PRESSED) ?? []).flatMap((pressed): ScreenKey[] => {
    const named = Object.hasOwn(KEYS, pressed) ? KEYS[pressed] : undefined
    if (named) return [named]
    return /^[^\p{C}]$/u.test(pressed) ? [{ char: pressed }] : []
  })
}

const drawn = ({ text, tone }: ScreenLine): string => `${tone ? `${TONES[tone]}${text}\x1b[0m` : text}\x1b[K`

type Stdin = Pick<ReadStream, 'on' | 'off' | 'pause' | 'resume' | 'setEncoding'>
type Stdout = Pick<WriteStream, 'on' | 'off' | 'write' | 'rows' | 'columns'>

export function terminalScreen(
  stdin: Stdin,
  stdout: Stdout,
  /** Meldet `exit`, auch wenn der Prozess unerwartet endet. */
  process: Pick<NodeJS.EventEmitter, 'on' | 'off'>,
  /** Dieselbe wie für die Rückfragen am selben Terminal. */
  mode: TerminalMode
): TerminalScreen {
  stdin.setEncoding('utf8')
  return {
    open(view) {
      let closed = false
      let before = ''
      let timer: ReturnType<typeof setTimeout> | undefined

      function draw(): void {
        clearTimeout(timer)
        timer = undefined
        if (closed) return
        // Manche Terminals nennen erst keine Größe oder 0.
        const size = { rows: stdout.rows || 24, columns: stdout.columns || 80 }
        const frame = view.render(size).slice(0, size.rows).map(drawn).join('\r\n')
        if (frame === before) return
        before = frame
        stdout.write(`\x1b[H${frame}\x1b[J`)
      }
      const changed = (): void => void (timer ??= setTimeout(draw, DRAW_WITHIN_MS))
      const resized = (): void => {
        before = ''
        changed()
      }
      const read = (chunk: string): void => {
        for (const key of keysOf(chunk)) {
          // Eine Taste kann die Ansicht schließen; die nächsten gelten ihr dann nicht mehr.
          if (closed) return
          view.key(key)
        }
        draw()
      }
      const restore = (): void => void stdout.write(LEAVE_SCREEN)
      const dispose = (): void => {
        if (closed) return
        closed = true
        clearTimeout(timer)
        stdin.pause()
        stdin.off('data', read).off('end', ended).off('error', ended)
        stdout.off('resize', resized)
        process.off('exit', restore)
        mode.release()
        restore()
      }
      const ended = (): void => {
        dispose()
        view.end()
      }

      process.on('exit', restore)
      stdout.on('resize', resized)
      stdin.on('data', read).on('end', ended).on('error', ended)
      mode.keys()
      stdin.resume()
      stdout.write(ENTER_SCREEN)
      draw()
      return { changed, dispose }
    }
  }
}
