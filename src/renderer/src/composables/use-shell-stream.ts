import type { IDisposable, Terminal } from '@xterm/xterm'
import type { MinimapApi } from '../../../shared/contract'
import type { PtyExit } from '../../../shared/terminal'
import { outputAcks } from '../../../shared/terminal/output-flow'
import { terminalNotice } from '../../../shared/terminal-notice'
import type { ShellEntry, useShellsStore } from '../stores/shells'
import { openOptions, streamAfterOpen, streamAtStart, streamOnChunk, type ShellStream } from '../terminal/shell-stream'
import { titlePerFrame } from '../terminal/shell-title'
import { resizeThrottle } from '../terminal/terminal-sizing'
import { m } from './use-i18n'

type Shells = ReturnType<typeof useShellsStore>

/** Was der Strom vom Terminal braucht; in Tests ein schlichtes Objekt. */
type StreamTerminal = Pick<Terminal, 'cols' | 'rows' | 'write'> & {
  onData(listener: (data: string) => void): IDisposable
  onResize(listener: (size: { cols: number; rows: number }) => void): IDisposable
  onTitleChange(listener: (title: string) => void): IDisposable
}

/** Die Dienste des Stroms; die Komponente reicht API, Store und Fenster herein. */
export interface ShellStreamServices {
  shell: Pick<MinimapApi['shell'], 'open' | 'write' | 'ack' | 'resize' | 'onData' | 'onExit'>
  entry: () => ShellEntry | undefined
  connected: Shells['connected']
  exited: (exit: PtyExit) => void
  ended: Shells['ended']
  opened: Shells['opened']
  retitled: (title: string) => void
  /** Ob das Fenster verborgen ist (`document.visibilityState`). */
  hidden: () => boolean
  /** Einmal je Bild (`requestAnimationFrame`). */
  frame: (run: () => void) => unknown
  report: (error: unknown) => void
}

interface ShellStreamInputs {
  shellId: string
  connection: string
  terminal: StreamTerminal
  /** Ob die Komponente noch dieselbe Shell zeigt. */
  current: () => boolean
  /** Wie oft neue Größen an die PTY gehen (`terminalSizingFor`). */
  resizeIntervalMs: number | undefined
}

/**
 * Ein- und Ausgabe einer Shell (terminal/42, terminal/48): hört auf Ausgabe und Ende, bevor die
 * Shell startet, folgt ihrem Titel, gibt Tasten und Größen weiter und startet sie dann
 * (`shell.open`). Was xterm gezeichnet hat, bestätigt es dem Hauptprozess (Flusskontrolle,
 * `output-flow.ts`): Bei Ausgabe ohne Ende staut sich so nichts, und ^C kommt sofort an. Im
 * verborgenen Fenster schon beim Empfang: Ein Build im minimierten Fenster läuft so schnell wie
 * im sichtbaren. Wann Antworten des Terminals an die Shell gehen, sagt `shell-stream.ts`.
 */
export function useShellStream(inputs: ShellStreamInputs, services: ShellStreamServices) {
  const { shellId, connection, terminal, current } = inputs
  const { shell } = services
  /** Neue Größen gehen gebremst an die PTY, wie bei den Sessions. */
  const resizes = resizeThrottle((size) => {
    if (current()) shell.resize({ shellId, size, connection })
  }, inputs.resizeIntervalMs)
  const cleanups: (() => void)[] = [() => resizes.dispose()]
  let stream: ShellStream = 'live'
  let acks: ReturnType<typeof outputAcks> | undefined
  const currentConnection = (other: string | undefined): boolean =>
    current() && (other === undefined || other === connection)

  function listen(): void {
    const flow = outputAcks((chars) => shell.ack({ shellId, chars, connection }))
    acks = flow
    cleanups.push(
      shell.onData(shellId, ({ data, phase, connection: source }) => {
        if (!currentConnection(source)) return
        stream = streamOnChunk(stream, phase, !!data)
        if (!data) return
        services.connected(shellId)
        const done = flow.received(data.length, !services.hidden())
        terminal.write(data, () => {
          if (!current()) return
          if (phase === 'replay') stream = 'live'
          done()
        })
      }),
      shell.onExit(shellId, ({ exit, connection: source }) => {
        if (!currentConnection(source)) return
        // Ging es nicht wie gewohnt zu Ende, steht der Grund im Terminal, in der Sprache der App.
        const notice = terminalNotice(exit, m().failures.terminal)
        if (notice) terminal.write(notice)
        // Mit Code 0 gehen Kachel und Feld, sonst bleibt die letzte Ausgabe lesbar (terminal/43).
        services.exited(exit)
      })
    )
  }

  /** Der Titel aus OSC 0/2, höchstens einmal je Bild (terminal/47). */
  function followTitle(): void {
    const titles = titlePerFrame(services.retitled, services.frame)
    const changed = terminal.onTitleChange((title) => titles.push(title))
    cleanups.push(
      () => changed.dispose(),
      () => titles.dispose()
    )
  }

  function forward(): void {
    stream = streamAtStart(services.entry())
    const input = terminal.onData((data) => {
      if (current() && stream === 'live') shell.write({ shellId, connection, data })
    })
    const resize = terminal.onResize((size) => resizes.request(size))
    cleanups.push(
      () => input.dispose(),
      () => resize.dispose()
    )
  }

  async function start(): Promise<void> {
    listen()
    followTitle()
    forward()
    try {
      const options = openOptions(services.entry())
      const result = await shell.open({
        shellId,
        size: { cols: terminal.cols, rows: terminal.rows },
        connection,
        ...options
      })
      if (!current()) return
      if (options.retained && !result.ok && result.reason === 'cancelled')
        return services.ended(shellId, { kind: 'lost' })
      stream = streamAfterOpen(stream, !!options.retained)
      services.opened(shellId, result)
    } catch (error) {
      if (!current()) return
      services.report(error)
      services.ended(shellId, { kind: 'start-failed' })
    }
  }

  return {
    start,
    /** Das Fenster wurde verborgen: Was schon kam, gilt als gezeichnet. */
    /** Die Seite wechselt ihre Sichtbarkeit; wird sie verdeckt, quittiert es sofort (`hidden`). */
    visibilityChanged: () => {
      if (current() && services.hidden()) acks?.hidden()
    },
    dispose: () => cleanups.forEach((cleanup) => cleanup())
  }
}
