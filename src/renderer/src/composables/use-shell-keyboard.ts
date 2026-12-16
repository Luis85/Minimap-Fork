import type { Terminal } from '@xterm/xterm'
import type { MinimapApi } from '../../../shared/contract'
import { pasteStepOf } from '../terminal/clipboard-paste'
import { terminalKeysFor, type TerminalAction, type TerminalKeys } from '../terminal/terminal-keys'
import { holdsFocus } from './use-terminal-intent'

/** Was die Tastatur einer Shell schreibt, liest und bindet; die Komponente reicht API und xterm herein. */
export interface ShellKeyboardServices {
  api: {
    host: MinimapApi['host']
    shell: Pick<MinimapApi['shell'], 'write'>
    clipboard: Pick<MinimapApi['clipboard'], 'writeText' | 'readPaste'>
  }
  /** Passt das Terminal an seinen Platz an (`useXterm().fit`). */
  fit: () => void
  /** Eigene Tasten an xterm binden (`useXterm().bindKeys`). */
  bindKeys: (keys: TerminalKeys, perform: (action: TerminalAction) => void, menuAllowed: () => boolean) => void
}

interface ShellKeyboardInputs {
  shellId: string
  connection: string
  terminal: Pick<Terminal, 'element' | 'focus' | 'blur' | 'getSelection' | 'clearSelection' | 'paste'>
  /** In einem Feld, also bedienbar. */
  fullscreen: () => boolean
  /** Das Feld hat die Tastatur des Hauptbereichs. */
  hasKeys: () => boolean
  /** Ein Overlay liegt über dem Fenster. */
  covered: () => boolean
  /** Der Zustand der Shell im Store (`open`, wenn sie läuft). */
  state: () => string | undefined
  /** Wohin das Terminal gehört: in ihm steckt die Kopfzeile des Feldes. */
  target: () => HTMLElement | undefined
  /** Welcher Dialog offen ist und ob das Fenster „Daneben“ offen ist. */
  dialog: () => string | undefined
  pickerOpen: () => boolean
  /** Das Terminal ist nicht abgebaut. */
  alive: () => boolean
  /** Dazu gehört es noch zu derselben Shell. */
  current: () => boolean
  /** Die Absicht, das Terminal zu bedienen; `false`, sobald jemand anderes die Tastatur nimmt. */
  intent: () => () => boolean
}

/**
 * Die Tastatur einer Shell (technik/249): Sie bekommt sie nur im aktiven Feld, solange weder die
 * Kopfzeile, die Suche, ein Umbenennen noch „Daneben“ sie hält. Strg+V, Strg+C mit Markierung,
 * Umschalt+Enter und der Rechtsklick unter Windows und Linux wie bei einer Session.
 */
export function useShellKeyboard(inputs: ShellKeyboardInputs, services: ShellKeyboardServices) {
  const { shellId, connection, terminal } = inputs
  /** Kopieren und Einfügen mit Strg unter Windows und Linux, wie im Terminal einer Session; F1 bleibt bei der Shell. */
  const keys = terminalKeysFor(services.api.host, 'shell')

  /** Die Kopfzeile des Feldes, die Suche, ein Dialog oder das Fenster „Daneben“ hat die Tastatur und behält sie. */
  function keysHeldElsewhere(): boolean {
    if (holdsFocus(inputs.target()?.closest('.shell-pane'))) return true
    const kind = inputs.dialog()
    return kind === 'rename' || kind === 'rename-shell' || kind === 'app-search' || inputs.pickerOpen()
  }

  /** Die Tastatur nur im aktiven Feld. */
  function activate(): void {
    if (!inputs.alive() || !terminal.element) return
    if (!inputs.fullscreen()) return terminal.blur()
    services.fit()
    if (!inputs.hasKeys()) return terminal.blur()
    if (!inputs.covered() && !keysHeldElsewhere()) terminal.focus()
  }

  async function pasteFromClipboard(): Promise<void> {
    if (!inputs.fullscreen() || !inputs.hasKeys() || inputs.covered() || inputs.state() !== 'open') return
    const stillWanted = inputs.intent()
    const content = await services.api.clipboard.readPaste()
    if (!stillWanted()) return
    const step = pasteStepOf(content, undefined)
    if (step.kind === 'insert') terminal.paste(step.text)
  }

  async function perform(action: TerminalAction): Promise<void> {
    if (!inputs.current()) return
    if (action.kind === 'send') return services.api.shell.write({ shellId, connection, data: action.data })
    if (action.kind === 'copy') {
      void services.api.clipboard.writeText(terminal.getSelection())
      return terminal.clearSelection()
    }
    if (action.kind === 'paste') await pasteFromClipboard()
  }

  /** Bindet die eigenen Tasten, sobald das Terminal steht; das Menü nur im Feld. */
  function bind(): void {
    if (keys) services.bindKeys(keys, (action) => void perform(action), inputs.fullscreen)
  }

  return { activate, perform, bind }
}
