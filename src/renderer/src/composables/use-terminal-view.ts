import { WebLinksAddon } from '@xterm/addon-web-links'
import { computed, onUnmounted, shallowRef, type ComputedRef, type Ref } from 'vue'
import type { SessionId, TerminalId } from '../../../shared/brands'
import type { TerminalSize } from '../../../shared/terminal'
import { api } from '../app/api'
import { useTerminalConnectionsStore } from '../stores/terminal-connections'
import { pasteStepOf } from '../terminal/clipboard-paste'
import { followTerminal, type TerminalListeners } from '../terminal/terminal-follow'
import type { TerminalAction, TerminalKeys } from '../terminal/terminal-keys'
import { resizeThrottle, terminalSizingFor, type ResizeThrottle } from '../terminal/terminal-sizing'
import { useOutputAcks } from './use-output-acks'
import { useXterm, type Xterm, type XtermSetup } from './use-xterm'

export interface TerminalViewSetup extends XtermSetup {
  /** Das Terminal einer Session: Es nimmt deren aktuelle Verbindung (`terminalConnections`); sonst eine eigene. */
  sessionId?: SessionId
  /** Was ein Link in der Ausgabe öffnet (`WebLinksAddon`); ohne Angabe erkennt xterm keine. */
  openLink?: (event: MouseEvent, uri: string) => void
}

/** Strg+V und der Rechtsklick: was die Art erlaubt und was sie mit dem Inhalt der Zwischenablage tut. */
export interface ClipboardPaste {
  /** Ob Einfügen jetzt gilt (Feld, Tastatur, kein Overlay, das Terminal läuft). */
  allowed(): boolean
  /** Der Wunsch nach der Tastatur, solange die Zwischenablage gelesen wird; das Ergebnis sagt, ob er noch gilt. */
  intent(): () => boolean
  insert(text: string): void
  /** Die Tasten, mit denen das Programm ein Bild selbst aus der Zwischenablage liest; ohne Angabe kein Bild. */
  imageKey?: string | undefined
  /** Nichts Passendes in der Zwischenablage. */
  notice?(): void
}

export interface TerminalActions {
  /** Das Terminal gehört noch zu dieser Hülle; sonst tut keine Taste etwas. */
  alive(): boolean
  /** Ob der Rechtsklick dem Terminal gehört. */
  menuAllowed(): boolean
  clipboard: ClipboardPaste
}

export interface TerminalViewModel extends Omit<Xterm, 'bindKeys'> {
  /** Die Fläche, in der xterm zeichnet; `TerminalView.vue` setzt sie mit `place`. */
  readonly host: Readonly<Ref<HTMLElement | undefined>>
  place: (element: unknown) => void
  /** Die Verbindung dieses Terminals (`useTerminalConnectionsStore`). */
  readonly connection: string
  /** Die Kennung, sobald der Kern das Terminal mit `terminal.opened` nennt. */
  readonly terminalId: ComputedRef<TerminalId | undefined>
  /** Wie das Terminal seine Größe an die PTY gibt (`terminal-sizing.ts`). */
  readonly sizing: ReturnType<typeof terminalSizingFor>
  /** Hört auf Ausgabe und Ende dieser Verbindung, bis die Hülle geht. */
  follow: (listeners: TerminalListeners) => void
  /** Ein angekommenes Stück; der Rückruf gehört an `terminal.write` und quittiert es (`useOutputAcks`). */
  acked: (chars: number) => () => void
  /** Zeichnet Ausgabe und quittiert sie, sobald sie gezeichnet ist. */
  show: (data: string) => void
  /** Eingabe an die PTY; vor der Kennung geht nichts. */
  write: (data: string) => void
  /** Eine Größe sofort an die PTY. */
  sendSize: (size: TerminalSize) => void
  /** Neue Größen gebremst an die PTY (`resizeThrottle`), solange `allowed` es sagt. */
  throttledSize: (allowed: () => boolean, initial?: TerminalSize) => ResizeThrottle
  /** Eigene Tasten und Rechtsklick unter Windows und Linux: Kopieren, Senden, Einfügen. */
  bindActions: (keys: TerminalKeys, actions: TerminalActions) => void
}

/**
 * Der Kern jedes Terminals der Oberfläche (terminal/79, ADR 0026 Q41): Aufbau
 * von xterm mit dem Aussehen der App (`useXterm`), Verbindung und Kennung aus
 * einem Store, Ausgabe mit Quittung, Eingabe und Größe an die PTY, Links,
 * Tasten und Einfügen aus der Zwischenablage. Was nur eine Art braucht (Aufbau
 * einer Session, Wiedergabe einer Shell, Start-Bestätigung), bleibt bei ihrer
 * Hülle; die Fläche zeigt `TerminalView.vue`. Mit der Hülle endet alles.
 */
export function useTerminalView(setup: TerminalViewSetup = {}): TerminalViewModel {
  const { sessionId, openLink, ...xtermSetup } = setup
  const host = shallowRef<HTMLElement>()
  const connections = useTerminalConnectionsStore()
  const connection = connections.connect(sessionId)
  const terminalId = computed(() => connections.terminalIdOf(connection))
  const xterm = useXterm(host, {
    ...xtermSetup,
    ...(openLink && { addons: () => [new WebLinksAddon(openLink), ...(xtermSetup.addons?.() ?? [])] })
  })
  const { bindKeys, ...drawing } = xterm
  const { terminal } = xterm
  const acked = useOutputAcks(() => terminalId.value, connection)
  const sizing = terminalSizingFor(api.host)
  const cleanups: (() => void)[] = []

  function write(data: string): void {
    const id = terminalId.value
    if (id) api.terminal.write({ terminalId: id, connection, data })
  }

  function sendSize(size: TerminalSize): void {
    const id = terminalId.value
    if (id) api.terminal.resize({ terminalId: id, connection, size })
  }

  async function perform(action: TerminalAction, { alive, clipboard }: TerminalActions): Promise<void> {
    if (!alive()) return
    if (action.kind === 'send') return write(action.data)
    if (action.kind === 'copy') {
      void api.clipboard.writeText(terminal.getSelection())
      return terminal.clearSelection()
    }
    if (action.kind !== 'paste' || !clipboard.allowed()) return
    const stillWanted = clipboard.intent()
    const content = await api.clipboard.readPaste()
    if (!stillWanted()) return
    const step = pasteStepOf(content, clipboard.imageKey)
    if (step.kind === 'insert') clipboard.insert(step.text)
    else if (step.kind === 'image') write(step.data)
    else clipboard.notice?.()
  }

  onUnmounted(() => {
    connections.release(connection, sessionId)
    for (const cleanup of cleanups) cleanup()
  })

  return {
    ...drawing,
    host,
    place: (element) => void (host.value = element instanceof HTMLElement ? element : undefined),
    connection,
    terminalId,
    sizing,
    follow(listeners) {
      cleanups.push(
        followTerminal(api.terminal, connection, {
          ...listeners,
          opened(opened) {
            connections.opened(connection, opened.terminalId)
            listeners.opened?.(opened)
          }
        })
      )
    },
    acked,
    show: (data) => terminal.write(data, acked(data.length)),
    write,
    sendSize,
    throttledSize(allowed, initial) {
      const throttle = resizeThrottle((size) => void (allowed() && sendSize(size)), sizing.resizeIntervalMs, initial)
      cleanups.push(() => throttle.dispose())
      return throttle
    },
    bindActions(keys, actions) {
      bindKeys(keys, (action) => void perform(action, actions), actions.menuAllowed)
    }
  }
}
