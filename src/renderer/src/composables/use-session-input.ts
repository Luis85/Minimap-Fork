import type { Terminal } from '@xterm/xterm'
import { watch, type Ref } from 'vue'
import type { MinimapApi } from '../../../shared/contract'
import type { TerminalData } from '../../../shared/terminal'
import type { useEntryMenuStore } from '../stores/entry-menu'
import type { useTerminalsStore } from '../stores/terminals'
import { pasteStepOf } from '../terminal/clipboard-paste'
import {
  keepsRightButton,
  keepsSelection,
  terminalIsOperable,
  type TerminalAction,
  type TerminalKeys
} from '../terminal/terminal-keys'
import type { AttachState } from './use-session-attach'
import { useTerminalPasteNotice } from './use-terminal-paste-notice'

/** Was die Eingaben brauchen; das Terminal reicht Stores, API und xterm herein. */
export interface SessionInputServices {
  store: Pick<ReturnType<typeof useTerminalsStore>, 'typeEarly' | 'takeTyped' | 'builds'>
  entryMenu: Pick<ReturnType<typeof useEntryMenuStore>, 'setInsertable' | 'clearInsertable'>
  api: {
    terminal: Pick<MinimapApi['terminal'], 'write'>
    clipboard: Pick<MinimapApi['clipboard'], 'writeText' | 'readPaste'>
  }
  /** Eigene Tasten an xterm binden (`useXterm().bindKeys`). */
  bindKeys: (keys: TerminalKeys, perform: (action: TerminalAction) => void, menuAllowed: () => boolean) => void
}

interface SessionInputs {
  sessionId: TerminalData['sessionId']
  terminal: Terminal
  /** Eigene Tasten für Einfügen, Kopieren und Umschalt+Enter. Nur unter Windows. */
  keys: TerminalKeys | undefined
  attachState: Readonly<Ref<AttachState>>
  fullscreen: () => boolean
  /** Das Feld hat die Tastatur des Hauptbereichs. */
  hasKeys: () => boolean
  /** Ein Overlay liegt über dem Fenster. */
  covered: () => boolean
  /** Das Bild steht: Bis dahin geht Getipptes in den Puffer des Aufbaus. */
  shown: () => boolean
  /** Dieses Terminal hängt an der aktuellen Verbindung (`useSessionAttach().current`). */
  current: () => boolean
  /** Das Terminal ist nicht abgebaut. */
  alive: () => boolean
  /** Die Absicht, das Terminal zu bedienen; `false`, sobald jemand anderes die Tastatur nimmt. */
  intent: () => () => boolean
  /** Gibt dem Terminal die Tastatur, sobald es an seinem Platz steht. */
  afterMove: () => void
}

/**
 * Was ins Terminal einer Session geht (technik/248): Getipptes, Eingefügtes, Strg+V, Kopieren,
 * „In Session einfügen“ aus dem Baum und Rechtsklick. Bis zum ersten Bild geht alles in den
 * Puffer des Aufbaus, in der Reihenfolge; nur Antworten des Terminals gehen sofort zur Session
 * (T4). Bedienen lässt es sich nur im Vollbild und solange `claude attach` läuft.
 */
export function useSessionInput(inputs: SessionInputs, services: SessionInputServices) {
  const { sessionId, terminal, keys } = inputs
  const { store, entryMenu, api } = services
  const { pasteNotice, showPasteNotice } = useTerminalPasteNotice()
  const cleanups: (() => void)[] = []

  function input(data: string): void {
    if (!inputs.current()) return
    const send = store.typeEarly(sessionId, data, inputs.shown())
    if (send) api.terminal.write({ sessionId, data: send })
  }

  // Was vor dem ersten Bild getippt wurde, auch vor der ID der Session, kommt als
  // Eingefügtes an. Das kann auch erst ankommen, wenn das Bild schon steht.
  // Steht das Bild, hat das Terminal die Tastatur (T3).
  watch([inputs.shown, () => store.builds.get(sessionId)?.typed], ([visible], [wasVisible]) => {
    if (!visible || !inputs.current()) return
    if (!wasVisible) inputs.afterMove()
    const typed = store.takeTyped(sessionId)
    if (typed) terminal.paste(typed)
  })

  /** Rechtsklick und Eingaben nur im bedienbaren Terminal. */
  function operable(): boolean {
    return terminalIsOperable({ fullscreen: inputs.fullscreen(), attachState: inputs.attachState.value })
  }

  /** Fügt den Text ein wie aus der Zwischenablage, danach hat das Terminal die Tastatur. */
  function paste(text: string): void {
    terminal.paste(text)
    terminal.focus()
  }

  /** Mehrzeilige Aufträge dürfen nie als Folge von Eingabetasten ankommen. */
  function pastePrompt(text: string) {
    if (!inputs.shown() || !operable() || !inputs.current() || !terminal.modes.bracketedPasteMode) return false
    terminal.paste(text)
    return true
  }

  /**
   * Meldet dem Store, ob dieses Terminal Eingaben annimmt, auch für „In Session einfügen“ im
   * Rechtsklick-Menü des Baums. Das gilt wie beim Ziehen nur im Vollbild und solange
   * `claude attach` läuft.
   */
  function syncInsertable(): void {
    if (inputs.alive() && operable()) entryMenu.setInsertable(sessionId, paste, pastePrompt)
    else entryMenu.clearInsertable(sessionId, paste)
  }

  /** Strg+V: Text wie eingefügt, ein Bild als Taste für claude, sonst ein kurzer Hinweis. */
  async function pasteFromClipboard(): Promise<void> {
    if (!inputs.fullscreen() || !inputs.hasKeys() || inputs.covered() || inputs.attachState.value === 'ended') return
    const stillWanted = inputs.intent()
    const content = await api.clipboard.readPaste()
    if (!stillWanted()) return
    const step = pasteStepOf(content, keys?.pasteImage)
    if (step.kind === 'insert') paste(step.text)
    else if (step.kind === 'image') api.terminal.write({ sessionId, data: step.data })
    else showPasteNotice()
  }

  /** Was eine Taste oder ein Rechtsklick auslöst (`terminal-keys.ts`). */
  async function perform(action: TerminalAction): Promise<void> {
    if (!inputs.current()) return
    if (action.kind === 'copy') {
      void api.clipboard.writeText(terminal.getSelection())
      terminal.clearSelection()
    } else if (action.kind === 'send') {
      api.terminal.write({ sessionId, data: action.data })
    } else if (action.kind === 'paste') {
      await pasteFromClipboard()
    }
  }

  /**
   * Die rechte Taste gehört dem Rechtsklick oben. Im Mausmodus meldete xterm.js sie sonst auch an
   * claude, und claude fügte selbst noch einmal ein (T14).
   */
  function keepRightButton(event: MouseEvent): void {
    const state = { fullscreen: inputs.fullscreen(), attachState: inputs.attachState.value, hasKeys: !!keys }
    if (keepsRightButton(event, state)) event.stopPropagation()
  }

  /**
   * Claude meldet sich jede Mausbewegung (Mausmodus 1003). xterm.js zählt die Meldung als Eingabe
   * und hebt die Markierung auf, bevor Strg+C oder der Rechtsklick sie kopieren. Darum gehen
   * Bewegungen ohne Taste nicht an claude, solange etwas markiert ist (T14).
   */
  function keepSelection(event: MouseEvent): void {
    if (keepsSelection(event, { hasKeys: !!keys, hasSelection: terminal.hasSelection() })) event.stopPropagation()
  }

  /** Hört auf Getipptes; unter Windows auch auf eigene Tasten, Rechtsklick und Auswahl. Bis `dispose`. */
  function bind(element: HTMLElement): void {
    terminal.onData(input)
    if (!keys) return
    services.bindKeys(keys, (action) => void perform(action), operable)
    for (const type of ['mousedown', 'mouseup'] as const) {
      element.addEventListener(type, keepRightButton, true)
      cleanups.push(() => element.removeEventListener(type, keepRightButton, true))
    }
    element.addEventListener('mousemove', keepSelection, true)
    cleanups.push(() => element.removeEventListener('mousemove', keepSelection, true))
  }

  // Außerhalb des Vollbilds nimmt das Terminal nichts an.
  watch(inputs.fullscreen, syncInsertable)

  return {
    pasteNotice,
    paste,
    syncInsertable,
    bind,
    dispose: () => cleanups.splice(0).forEach((cleanup) => cleanup())
  }
}
