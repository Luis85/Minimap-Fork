import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { isPlaceholderLine, SETTLE_GIVE_UP_MS, settleDetector } from '../../../shared/screen-settle'
import type { SessionId } from '../../../shared/brands'
import { exitCodeOfPty } from '../../../shared/terminal'
import type { PtyExit, TerminalData, TerminalExit } from '../../../shared/terminal'
import { pathPlatformFor } from '../../../shared/path-containment'
import { terminalNotice } from '../../../shared/terminal-notice'
import { api } from '../app/api'
import { errorText } from '../errors/readable-error'
import { attachFollowUp, exitFollowUp } from '../sessions/attach-outcome'
import { isComplete } from '../sessions/start-steps'
import { useTerminalsStore } from '../stores/terminals'
import { useTerminalConnectionsStore } from '../stores/terminal-connections'
import { useDialogsStore } from '../stores/dialogs'
import { useDragStore } from '../stores/drag'
import { useEntryMenuStore } from '../stores/entry-menu'
import { useEnvironmentStore } from '../stores/environment'
import { useViewStore } from '../stores/view'
import { useOverlaysStore } from '../stores/overlays'
import { fileLinkProvider, type FileLinkSetup } from '../terminal/file-links'
import { keepsRightButton, keepsSelection, terminalIsOperable, terminalKeysFor } from '../terminal/terminal-keys'
import { screenLines, screenOf } from '../terminal/terminal-screen'
import type { ResizeThrottle } from '../terminal/terminal-sizing'
import { m } from './use-i18n'
import { useOpenFile } from './use-open-file'
import { useSessionTerminalFit, waitForStableLayout } from './use-session-terminal-fit'
import { holdsFocus, useTerminalFocus } from './use-terminal-intent'
import { useTerminalPasteNotice } from './use-terminal-paste-notice'
import { useTerminalDrop } from './use-terminal-drop'
import { useTerminalLinks } from './use-terminal-links'
import { useTerminalView } from './use-terminal-view'

export interface SessionTerminalProps {
  sessionId: SessionId
  /** Im Vollbild, also bedienbar. */
  fullscreen: boolean
  sidebarActive?: boolean | undefined
  /** Wohin das Terminal gehört. Ohne Ziel bleibt es unsichtbar, wo es ist. */
  target?: HTMLElement | undefined
}

/**
 * Dateipfade als Links (terminal/59): nur im Vollbild, relativ zum
 * Arbeitsordner der Session oder zur Umgebung, nur vorhandene Dateien.
 */
function sessionFileLinks(props: SessionTerminalProps, buffer: FileLinkSetup['buffer']): FileLinkSetup {
  const store = useTerminalsStore()
  const environment = useEnvironmentStore()
  return {
    buffer,
    context: () => {
      const root = environment.environment?.path
      if (!props.fullscreen || !root) return undefined
      return { root, cwd: store.known(props.sessionId)?.cwd, platform: pathPlatformFor(api.host.id) }
    },
    existing: (entries) => api.explorer.existingFiles(entries),
    // Wie Cmd+P; `:42-50` geht zu Zeile 42, ohne Auswahl (terminal/60).
    open: useOpenFile()
  }
}

/**
 * Das Terminal einer Session (`TerminalPane.vue`): `claude attach` in der
 * Warteschlange, Aufbau bis zum ersten Bild, vorab Getipptes, Ende und „Neu
 * verbinden“, Dateilinks, Ziehen und „In Session einfügen“. Dasselbe Terminal
 * zieht zwischen Kachel und Vollbild um und hat an beiden Orten dieselbe, volle
 * Größe. Aufbau von xterm, Verbindung, Quittung, Tasten und Einfügen kommen aus
 * dem Kern `useTerminalView` (terminal/79).
 */
export function useSessionTerminal(props: SessionTerminalProps) {
  const store = useTerminalsStore()
  const connections = useTerminalConnectionsStore()
  const dialogs = useDialogsStore()
  /** „Umbenennen“ und die Suche behalten die Tastatur: Das Terminal nimmt sie ihnen nicht. */
  const holdsKeys = computed(() => ['rename', 'rename-shell', 'app-search'].includes(dialogs.open?.kind ?? ''))
  const drag = useDragStore()
  const entryMenu = useEntryMenuStore()
  const mainView = useViewStore()
  const overlays = useOverlaysStore()
  const hasKeys = computed(() => props.sidebarActive ?? mainView.hasKeys(props.sessionId))

  const fileLinks = sessionFileLinks(props, () => terminal.buffer.active)

  const links = useTerminalLinks(
    () => terminal.buffer.active,
    fileLinks,
    // Erst wenn der Dialog weg ist: Solange er modal offen ist, nimmt das Terminal keinen Fokus an.
    () => void focus.afterMove()
  )

  const view = useTerminalView({
    sessionId: props.sessionId,
    options: {
      // Claude Code nutzt die Maus selbst. Mit Option lässt sich trotzdem markieren.
      macOptionClickForcesSelection: true,
      // Für Links, die das Programm selbst als Link ausgibt (OSC 8). Auch `file://`;
      // was nicht ins Web führt, entscheidet `activateLink`.
      linkHandler: {
        allowNonHttpProtocols: true,
        activate: links.activateLink,
        hover: links.hoverLink,
        leave: links.leaveLink
      }
    },
    openLink: links.openLink,
    resized: () => resized()
  })
  const { terminal, fit, write } = view
  /** Eigene Tasten für Einfügen, Kopieren und Umschalt+Enter. Nur unter Windows. */
  const keys = terminalKeysFor(api.host)
  /** Dateien aufs Terminal ziehen; es fügt sie ein wie aus der Zwischenablage. */
  const drop = useTerminalDrop(() => ({ fullscreen: props.fullscreen, attachState: attachState.value }), keys, paste)
  const cleanups: (() => void)[] = []

  /** Ganz unten in einer neuen Zeile: Die Kachel zeigt nur die unteren Zeilen. */
  const toBottomLine = '\x1b[0m\x1b[999;1H\r\n'

  let unmounted = false
  /**
   * Wie weit `claude attach` ist. Bis zur ersten Ausgabe läuft noch die
   * Login-Shell. `ended`: Es ist zu Ende oder gar nicht erst entstanden.
   */
  const attachState = ref<'starting' | 'running' | 'ended'>('starting')

  /**
   * Das Terminal ist erst zu sehen, wenn sein Bild steht. Bis dahin zeigt die
   * Ansicht die Schritte des Aufbaus (`StartSteps.vue`).
   */
  const shown = computed(() => {
    const build = store.builds.get(props.sessionId)
    return !build || isComplete(build)
  })
  store.buildStarted(props.sessionId)
  const restartBlocked = computed(() => store.builds.get(props.sessionId)?.restartBlocked)
  /** Der Prozess, der die Terminals hält, ist abgestürzt: „Neu verbinden“. */
  const connectionLost = ref(false)
  /** `claude attach` endete mit einem Fehler, nachdem das Bild stand: „Neu verbinden“. */
  const endedWith = ref<string>()
  /** Der Versuch, zu dem dieses Terminal gehört (`retryAttach`). */
  const attempt = store.attempts.get(props.sessionId) ?? 0
  /** Wartet, bis es anhängen darf (`attach-queue.ts`). */
  const turn = store.turnKey(props.sessionId, attempt)
  const identity = { sessionId: props.sessionId, connection: view.connection }
  const currentMount = (): boolean =>
    !unmounted && connections.sessions.current(identity) && (store.attempts.get(props.sessionId) ?? 0) === attempt
  const focus = useTerminalFocus(
    [
      () => props.fullscreen,
      () => props.target,
      () => props.sessionId,
      holdsKeys,
      () => drag.pickerOpen,
      () => overlays.top?.id,
      () => (props.sidebarActive === undefined ? mainView.activePane : undefined),
      hasKeys,
      currentMount,
      () => attachState.value === 'ended'
    ],
    activate
  )
  /** Meldet dem Aufbau, wann das Bild steht und ob Claude Code die Session weckt. */
  const screen = settleDetector(
    () => store.buildProgress(props.sessionId, 'settled', attempt),
    (note) => store.buildProgress(props.sessionId, note, attempt)
  )

  /**
   * Bis zum ersten Bild geht alles in den Puffer des Aufbaus, in der
   * Reihenfolge; nur Antworten des Terminals gehen sofort zur Session (T4).
   */
  function input(data: string): void {
    if (!currentMount()) return
    const send = store.typeEarly(props.sessionId, data, shown.value)
    if (send) write(send)
  }

  // Was vor dem ersten Bild getippt wurde, auch vor der ID der Session, kommt als
  // Eingefügtes an. Das kann auch erst ankommen, wenn das Bild schon steht.
  // Steht das Bild, hat das Terminal die Tastatur (T3).
  watch([shown, () => store.builds.get(props.sessionId)?.typed], ([visible], [wasVisible]) => {
    if (!visible || !currentMount()) return
    if (!wasVisible) void focus.afterMove()
    const typed = store.takeTyped(props.sessionId)
    if (typed) terminal.paste(typed)
  })

  /** Scheitert vor dem ersten Bild: Die Meldung steht am Schritt. */
  function failBeforeShown(message: string): void {
    if (!shown.value) store.buildProgress(props.sessionId, { failure: message }, attempt)
  }

  /**
   * Endet `claude attach` vor dem ersten Bild, steht sein Grund im Terminal:
   * dessen nicht leere Zeilen ohne die Platzhalter, dann die Meldung (T8).
   */
  function failWithScreen(message: string): void {
    if (shown.value) return
    terminal.write('', () => {
      const lines = screenLines(terminal).filter((line) => !isPlaceholderLine(line))
      failBeforeShown([...lines, message].join('\n'))
    })
  }

  function setAttachState(state: typeof attachState.value): void {
    attachState.value = state
    syncInsertable()
  }

  /**
   * Meldet dem Store, ob dieses Terminal Eingaben annimmt, auch für „In Session
   * einfügen“ im Rechtsklick-Menü des Baums. Das gilt wie beim Ziehen nur im
   * Vollbild und solange `claude attach` läuft.
   */
  function syncInsertable(): void {
    const takesInput = !unmounted && operable()
    if (takesInput) entryMenu.setInsertable(props.sessionId, paste, pastePrompt)
    else entryMenu.clearInsertable(props.sessionId, paste)
  }

  /** Mehrzeilige Aufträge dürfen nie als Folge von Eingabetasten ankommen. */
  function pastePrompt(text: string) {
    if (!shown.value || !operable() || !currentMount() || !terminal.modes.bracketedPasteMode) return false
    terminal.paste(text)
    return true
  }

  /** Fügt den Text ein wie aus der Zwischenablage, danach hat das Terminal die Tastatur. */
  function paste(text: string): void {
    terminal.paste(text)
    terminal.focus()
  }

  const { pasteNotice, showPasteNotice } = useTerminalPasteNotice()

  /** Rechtsklick nur im bedienbaren Terminal. */
  function operable(): boolean {
    return terminalIsOperable({ fullscreen: props.fullscreen, attachState: attachState.value })
  }

  /**
   * Die rechte Taste gehört dem Rechtsklick oben. Im Mausmodus meldete xterm.js
   * sie sonst auch an claude, und claude fügte selbst noch einmal ein (T14).
   */
  function keepRightButton(event: MouseEvent): void {
    if (keepsRightButton(event, { fullscreen: props.fullscreen, attachState: attachState.value, hasKeys: !!keys })) {
      event.stopPropagation()
    }
  }

  /**
   * Claude meldet sich jede Mausbewegung (Mausmodus 1003). xterm.js zählt die
   * Meldung als Eingabe und hebt die Markierung auf, bevor Strg+C oder der
   * Rechtsklick sie kopieren. Darum gehen Bewegungen ohne Taste nicht an claude,
   * solange etwas markiert ist (T14).
   */
  function keepSelection(event: MouseEvent): void {
    if (keepsSelection(event, { hasKeys: !!keys, hasSelection: terminal.hasSelection() })) event.stopPropagation()
  }

  const resized = useSessionTerminalFit(fit, () => props.fullscreen, currentMount, view.sizing)

  /** Neue Größen für die PTY, ab dem Anhängen. */
  let resizes: ResizeThrottle | undefined

  /** Hört auf Ausgabe, Bildschirm-Anfragen und das Ende der Session, bis die Komponente geht. */
  function listen(sessionId: SessionId): void {
    // Nur die eigene Verbindung: Ein alter Versuch derselben Session schreibt nicht mehr hinein.
    const ours = (event: { connection?: string }) =>
      currentMount() && connections.sessions.current({ ...event, sessionId })
    const data = (event: TerminalData): void => {
      if (!ours(event) || attachState.value === 'ended') return
      if (attachState.value === 'starting') {
        setAttachState('running')
        store.buildProgress(sessionId, 'output', attempt)
        store.attachDone(turn)
      }
      screen.receive(event.data)
      terminal.write(event.data, view.acked(event.data.length))
    }
    view.follow({ data, exit })
    cleanups.push(
      api.terminal.onReadScreen(sessionId, (request) => {
        // Erst wenn alle Ausgabe von davor gezeichnet ist.
        if (!currentMount() || !connections.sessions.current(request)) return
        terminal.write('', () => {
          if (currentMount()) api.terminal.sendScreen({ requestId: request.requestId, screen: screenOf(terminal) })
        })
      })
    )
    function exit({ exit, ...event }: TerminalExit): void {
      if (!ours(event) || attachState.value === 'ended') return
      setAttachState('ended')
      screen.dispose()
      store.attachDone(turn)
      if (exit.kind === 'host-lost' && exit.restartBlocked)
        return store.buildProgress(sessionId, 'restart-blocked', attempt)
      // Ging es nicht wie gewohnt zu Ende, steht der Grund im Terminal, in der Sprache der App.
      const notice = terminalNotice(exit, m().failures.terminal)
      if (notice) terminal.write(notice)
      ended(exit)
    }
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
    // Jedes Ende mit Fehler hat einen Weg weiter: das Banner mit „Neu verbinden“ (T9).
    endedWith.value = message
    failWithScreen(message)
    terminal.write(`${toBottomLine}${message}`)
  }

  /** Nach der Antwort des Hauptprozesses: aufräumen, was inzwischen nicht mehr gebraucht wird, dann weiter. */
  async function settleAttach(sessionId: SessionId, attached: boolean, stillWanted: () => boolean): Promise<void> {
    const next = attachFollowUp(attached ? 'attached' : 'elsewhere', !currentMount())
    // Ein alter Versuch räumt nur die eigene Verbindung auf, auch wenn die Session schon wieder ein Feld hat.
    if (next === 'detach') return store.detach(identity.sessionId, identity.connection)
    if (next === 'leave') {
      store.attachDone(turn)
      await store.leaveToOtherWindow(sessionId, () => !overlays.covered && stillWanted())
    } else if (next === 'fit') {
      // Hat sich der Platz beim Anhängen geändert, bekommt die PTY jetzt die Größe (T10).
      fit()
      resizes?.request({ cols: terminal.cols, rows: terminal.rows })
    }
  }

  async function attach(): Promise<void> {
    const { sessionId } = props
    listen(sessionId)
    try {
      // Unter Windows hängen nur wenige zugleich an, die wichtigsten zuerst.
      await store.attachTurn(turn)
      if (!currentMount()) return
      store.buildProgress(props.sessionId, 'turn', attempt)
      // Kommt nie Ausgabe, ist nach der Obergrenze des Aufbaus trotzdem das nächste dran.
      const turnTimer = setTimeout(() => store.attachDone(turn), SETTLE_GIVE_UP_MS)
      cleanups.push(() => clearTimeout(turnTimer))
      // Erst wenn Schrift und Layout stehen: sonst folgt gleich eine zweite Größe.
      if (view.sizing.layoutWaitMs !== undefined) {
        await waitForStableLayout(() => view.host.value, view.sizing.layoutWaitMs)
        if (!currentMount()) return
        fit()
      }
      const size = { cols: terminal.cols, rows: terminal.rows }
      // Ab jetzt bekommt die PTY nur neue, echte Größen; unter Windows gebremst.
      resizes = view.throttledSize(currentMount, size)
      const stillWanted = store.guardFocusOrder(focus.intent(true))
      const result = await api.terminal.attach({ ...identity, size })
      if (result.ok) await settleAttach(sessionId, result.attached, stillWanted)
      else attachFailed(sessionId, result.failure.message)
    } catch (error) {
      attachFailed(sessionId, errorText(error))
    }
  }

  /** Das Anhängen ist gescheitert (`busy`, `elsewhere` oder Unerwartetes): Der Grund steht im Terminal. */
  function attachFailed(sessionId: SessionId, reason: string): void {
    if (attachFollowUp('failed', !currentMount()) === 'nothing') return
    store.attachDone(turn)
    setAttachState('ended')
    screen.dispose()
    const message = m().environment.terminal.openFailed(reason)
    failBeforeShown(message)
    terminal.write(`${toBottomLine}${message}`)
    store.fail(sessionId)
  }

  /** Tastatur nur im Vollbild. */
  function activate(): void {
    if (!currentMount() || !terminal.element) return
    if (!props.fullscreen) return terminal.blur()
    view.useWebgl()
    fit()
    // In der geteilten Ansicht gehört die Tastatur nur der aktiven Hälfte.
    if (!hasKeys.value) return terminal.blur()
    if (holdsFocus(props.target?.closest('.fullscreen'), '.start-steps')) return
    if (!holdsKeys.value && !drag.pickerOpen && !overlays.covered) terminal.focus()
  }

  /** Tastatur, Rechtsklick und Auswahl des Terminals; sie gelten, bis die Komponente geht. */
  function bindKeys(keys: NonNullable<ReturnType<typeof terminalKeysFor>>, element: HTMLElement): void {
    view.bindActions(keys, {
      alive: currentMount,
      menuAllowed: operable,
      // Strg+V: Text wie eingefügt, ein Bild als Taste für claude, sonst ein kurzer Hinweis.
      clipboard: {
        allowed: () => props.fullscreen && hasKeys.value && !overlays.covered && attachState.value !== 'ended',
        intent: () => focus.intent(true, terminal.element),
        imageKey: keys.pasteImage,
        insert: paste,
        notice: showPasteNotice
      }
    })
    for (const type of ['mousedown', 'mouseup'] as const) {
      element.addEventListener(type, keepRightButton, true)
      cleanups.push(() => element.removeEventListener(type, keepRightButton, true))
    }
    element.addEventListener('mousemove', keepSelection, true)
    cleanups.push(() => element.removeEventListener('mousemove', keepSelection, true))
  }

  onMounted(async () => {
    const element = await focus.open(view.openLive)
    if (!element || !currentMount()) return
    terminal.onData(input)
    if (keys) bindKeys(keys, element)
    terminal.onResize((size) => resizes?.request(size))
    const fileLinkRegistration = terminal.registerLinkProvider(fileLinkProvider(fileLinks))
    cleanups.push(() => fileLinkRegistration.dispose())
    void attach()
  })

  // Außerhalb des Vollbilds nimmt das Terminal nichts an.
  watch(() => props.fullscreen, syncInsertable)

  onUnmounted(() => {
    unmounted = true
    // Mit dem Terminal endet sein `claude attach` (terminal/28); die Verbindung gibt der Kern frei.
    store.detach(identity.sessionId, identity.connection)
    syncInsertable()
    screen.dispose()
    store.attachDone(turn)
    store.buildEnded(props.sessionId, attempt)
    cleanups.forEach((cleanup) => cleanup())
  })

  return {
    view,
    terminalId: view.terminalId,
    shown,
    restartBlocked,
    connectionLost,
    endedWith,
    pasteNotice,
    links,
    drop,
    retry: () => store.retryAttach(props.sessionId)
  }
}
