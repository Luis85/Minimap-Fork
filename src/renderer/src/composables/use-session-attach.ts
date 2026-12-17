import type { Terminal } from '@xterm/xterm'
import { ref } from 'vue'
import type { MinimapApi } from '../../../shared/contract'
import { isPlaceholderLine, SETTLE_GIVE_UP_MS, settleDetector } from '../../../shared/screen-settle'
import { exitCodeOfPty, type PtyExit, type TerminalData } from '../../../shared/terminal'
import { terminalNotice } from '../../../shared/terminal-notice'
import { errorText } from '../errors/readable-error'
import { attachFollowUp, exitFollowUp } from '../sessions/attach-outcome'
import type { useTerminalsStore } from '../stores/terminals'
import { screenLines, screenOf } from '../terminal/terminal-screen'
import { resizeThrottle, type ResizeThrottle, type TerminalSizing } from '../terminal/terminal-sizing'
import { m } from './use-i18n'
import { waitForStableLayout } from './use-session-terminal-fit'

type SessionId = TerminalData['sessionId']
type Terminals = ReturnType<typeof useTerminalsStore>

/** Wie weit `claude attach` ist. Bis zur ersten Ausgabe läuft noch die Login-Shell. `ended`: Es ist zu Ende oder gar nicht erst entstanden. */
export type AttachState = 'starting' | 'running' | 'ended'

/** Was das Anhängen braucht; das Terminal reicht Store, API und xterm herein. */
export interface AttachServices {
  store: Pick<
    Terminals,
    | 'buildStarted'
    | 'turnKey'
    | 'attempts'
    | 'connections'
    | 'buildProgress'
    | 'attachTurn'
    | 'attachDone'
    | 'guardFocusOrder'
    | 'detach'
    | 'leaveToOtherWindow'
    | 'fail'
    | 'buildEnded'
  >
  terminal: Pick<MinimapApi['terminal'], 'attach' | 'resize' | 'onData' | 'onReadScreen' | 'onExit' | 'sendScreen'>
}

interface AttachInputs {
  sessionId: SessionId
  terminal: Terminal
  /** Das Bild steht: Bis dahin zeigt die Ansicht die Schritte des Aufbaus. */
  shown: () => boolean
  sizing: TerminalSizing
  host: () => HTMLElement | undefined
  fit: () => void
  /** Jeder Wechsel von `attachState`, auch beim Abbau (für „In Session einfügen“). */
  stateChanged: () => void
  /** Die Absicht, das Terminal zu bedienen; `false`, sobald jemand anderes die Tastatur nimmt. */
  intent: () => () => boolean
  /** Ein Overlay liegt über dem Fenster. */
  covered: () => boolean
}

/** Ganz unten in einer neuen Zeile: Die Kachel zeigt nur die unteren Zeilen. */
const toBottomLine = '\x1b[0m\x1b[999;1H\r\n'

/**
 * `claude attach` für das Terminal einer Session (infrastructure/24). Unter Windows hängen nur wenige
 * zugleich an, die wichtigsten zuerst (`attach-queue.ts`). Bis zum ersten Bild meldet es dem
 * Aufbau jeden Schritt; endet es davor, steht sein Grund am Schritt: die nicht leeren Zeilen
 * ohne Platzhalter, dann die Meldung (T8). Danach führt jedes Ende mit Fehler zum Banner mit
 * „Neu verbinden“ (T9). Ein alter Versuch oder ein abgebautes Terminal räumt nur die eigene
 * Verbindung auf.
 */
export function useSessionAttach(inputs: AttachInputs, services: AttachServices) {
  const { sessionId, terminal } = inputs
  const { store, terminal: pty } = services
  store.buildStarted(sessionId)
  const attachState = ref<AttachState>('starting')
  /** Der Prozess, der die Terminals hält, ist abgestürzt: „Neu verbinden“. */
  const connectionLost = ref(false)
  /** `claude attach` endete mit einem Fehler, nachdem das Bild stand: „Neu verbinden“. */
  const endedWith = ref<string>()
  /** Wartet, bis es anhängen darf (`attach-queue.ts`). */
  const turn = store.turnKey(sessionId, store.attempts.get(sessionId) ?? 0)
  /** Der Versuch, zu dem dieses Terminal gehört (`retryAttach`). */
  const attempt = store.attempts.get(sessionId) ?? 0
  const identity = { sessionId, connection: store.connections.open(sessionId) }
  let disposed = false
  const cleanups: (() => void)[] = []
  /** Neue Größen für die PTY, ab dem Anhängen. */
  let resizes: ResizeThrottle | undefined
  const current = (): boolean =>
    !disposed && store.connections.current(identity) && (store.attempts.get(sessionId) ?? 0) === attempt
  /** Meldet dem Aufbau, wann das Bild steht und ob Claude Code die Session weckt. */
  const screen = settleDetector(
    () => store.buildProgress(sessionId, 'settled', attempt),
    (note) => store.buildProgress(sessionId, note, attempt)
  )

  function setState(state: AttachState): void {
    attachState.value = state
    inputs.stateChanged()
  }

  /** Scheitert vor dem ersten Bild: Die Meldung steht am Schritt. */
  function failBeforeShown(message: string): void {
    if (!inputs.shown()) store.buildProgress(sessionId, { failure: message }, attempt)
  }

  function failWithScreen(message: string): void {
    if (inputs.shown()) return
    terminal.write('', () => {
      const lines = screenLines(terminal).filter((line) => !isPlaceholderLine(line))
      failBeforeShown([...lines, message].join('\n'))
    })
  }

  /** Nach dem Ende der Session: Bei Fehler zeigt das Banner den Weg weiter. */
  function ended(exit: PtyExit): void {
    const followUp = exitFollowUp(exit)
    if (followUp === 'quiet') return
    // Die Meldung kam schon als Ausgabe. Die Session läuft weiter.
    if (followUp === 'connection-lost') {
      connectionLost.value = true
      return failBeforeShown(m().environment.terminal.connectionLost)
    }
    const message = m().environment.terminal.attachEnded(exitCodeOfPty(exit))
    endedWith.value = message
    failWithScreen(message)
    terminal.write(`${toBottomLine}${message}`)
  }

  /** Hört auf Ausgabe, Bildschirm-Anfragen und das Ende der Session, bis das Terminal geht. */
  function listen(): void {
    cleanups.push(
      pty.onData(sessionId, (output) => {
        if (!current() || !store.connections.current(output) || attachState.value === 'ended') return
        if (attachState.value === 'starting') {
          setState('running')
          store.buildProgress(sessionId, 'output', attempt)
          store.attachDone(turn)
        }
        screen.receive(output.data)
        terminal.write(output.data)
      }),
      pty.onReadScreen(sessionId, (request) => {
        // Erst wenn alle Ausgabe von davor gezeichnet ist.
        if (!current() || !store.connections.current(request)) return
        terminal.write('', () => {
          if (current()) pty.sendScreen({ requestId: request.requestId, screen: screenOf(terminal) })
        })
      }),
      pty.onExit(sessionId, (exit) => {
        if (!current() || !store.connections.current(exit) || attachState.value === 'ended') return
        setState('ended')
        screen.dispose()
        store.attachDone(turn)
        if (exit.exit.kind === 'host-lost' && exit.exit.restartBlocked)
          return store.buildProgress(sessionId, 'restart-blocked', attempt)
        // Ging es nicht wie gewohnt zu Ende, steht der Grund im Terminal, in der Sprache der App.
        const notice = terminalNotice(exit.exit, m().failures.terminal)
        if (notice) terminal.write(notice)
        ended(exit.exit)
      })
    )
  }

  /** Nach der Antwort des Hauptprozesses: aufräumen, was inzwischen nicht mehr gebraucht wird, dann weiter. */
  async function settle(attached: boolean, stillWanted: () => boolean): Promise<void> {
    const next = attachFollowUp(attached ? 'attached' : 'elsewhere', !current())
    // Ein alter Versuch räumt nur die eigene Verbindung auf, auch wenn die Session schon wieder ein Feld hat.
    if (next === 'detach') return store.detach(identity.sessionId, identity.connection)
    if (next === 'leave') {
      store.attachDone(turn)
      await store.leaveToOtherWindow(sessionId, () => !inputs.covered() && stillWanted())
    } else if (next === 'fit') {
      // Hat sich der Platz beim Anhängen geändert, bekommt die PTY jetzt die Größe (T10).
      inputs.fit()
      resizes?.request({ cols: terminal.cols, rows: terminal.rows })
    }
  }

  /** Das Anhängen ist gescheitert (`busy`, `elsewhere` oder Unerwartetes): Der Grund steht im Terminal. */
  function failed(reason: string): void {
    if (attachFollowUp('failed', !current()) === 'nothing') return
    store.attachDone(turn)
    setState('ended')
    screen.dispose()
    const message = m().environment.terminal.openFailed(reason)
    failBeforeShown(message)
    terminal.write(`${toBottomLine}${message}`)
    store.fail(sessionId)
  }

  /** Wartet auf seinen Zug und auf ein ruhiges Layout; `false`, wenn das Terminal inzwischen ging. */
  async function ready(): Promise<boolean> {
    await store.attachTurn(turn)
    if (!current()) return false
    store.buildProgress(sessionId, 'turn', attempt)
    // Kommt nie Ausgabe, ist nach der Obergrenze des Aufbaus trotzdem das nächste dran.
    const turnTimer = setTimeout(() => store.attachDone(turn), SETTLE_GIVE_UP_MS)
    cleanups.push(() => clearTimeout(turnTimer))
    // Erst wenn Schrift und Layout stehen: sonst folgt gleich eine zweite Größe.
    if (inputs.sizing.layoutWaitMs === undefined) return true
    await waitForStableLayout(inputs.host, inputs.sizing.layoutWaitMs)
    if (!current()) return false
    inputs.fit()
    return true
  }

  async function attach(): Promise<void> {
    listen()
    try {
      if (!(await ready())) return
      const size = { cols: terminal.cols, rows: terminal.rows }
      // Ab jetzt bekommt die PTY nur neue, echte Größen; unter Windows gebremst.
      resizes = resizeThrottle(
        (next) => {
          if (current()) pty.resize({ sessionId, size: next })
        },
        inputs.sizing.resizeIntervalMs,
        size
      )
      const stillWanted = store.guardFocusOrder(inputs.intent())
      const result = await pty.attach({ ...identity, size })
      if (result.ok) await settle(result.attached, stillWanted)
      else failed(result.failure.message)
    } catch (error) {
      failed(errorText(error))
    }
  }

  /** Mit dem Terminal endet sein `claude attach` (terminal/28). */
  function dispose(): void {
    disposed = true
    store.connections.close(identity)
    store.detach(identity.sessionId, identity.connection)
    inputs.stateChanged()
    screen.dispose()
    store.attachDone(turn)
    store.buildEnded(sessionId, attempt)
    resizes?.dispose()
    cleanups.forEach((cleanup) => cleanup())
  }

  return {
    attachState,
    connectionLost,
    endedWith,
    attempt,
    current,
    /** Das Terminal hängt noch: Es ist nicht abgebaut. */
    alive: () => !disposed,
    /** Eine neue Größe des Terminals für die PTY. */
    resized: (size: { cols: number; rows: number }) => resizes?.request(size),
    attach,
    dispose
  }
}
