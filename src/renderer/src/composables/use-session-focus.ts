import type { Terminal } from '@xterm/xterm'
import { computed } from 'vue'
import type { TerminalData } from '../../../shared/terminal'
import { dialogKeepsKeys, focusStep } from '../terminal/terminal-focus'
import type { useDialogsStore } from '../stores/dialogs'
import type { useDragStore } from '../stores/drag'
import type { useOverlaysStore } from '../stores/overlays'
import type { useViewStore } from '../stores/view'
import { holdsFocus, useTerminalFocus } from './use-terminal-intent'

interface FocusInputs {
  sessionId: () => TerminalData['sessionId']
  fullscreen: () => boolean
  /** Wohin das Terminal gehört. */
  target: () => HTMLElement | undefined
  /** Die Tastatur der Seitenleiste; ohne Angabe gilt die des Hauptbereichs. */
  sidebarActive: () => boolean | undefined
  /** Dieses Terminal hängt an der aktuellen Verbindung (`useSessionAttach().current`). */
  current: () => boolean
  /** `claude attach` ist zu Ende. */
  ended: () => boolean
  terminal: Terminal
  fit: () => void
}

/** Wer die Tastatur sonst hält; das Terminal reicht die Stores herein. */
export interface FocusServices {
  dialogs: Pick<ReturnType<typeof useDialogsStore>, 'open'>
  drag: Pick<ReturnType<typeof useDragStore>, 'pickerOpen'>
  overlays: Pick<ReturnType<typeof useOverlaysStore>, 'top' | 'covered'>
  mainView: Pick<ReturnType<typeof useViewStore>, 'activePane' | 'hasKeys'>
}

/**
 * Wann das Terminal einer Session die Tastatur hat (technik/248): nur im Vollbild, in der
 * geteilten Ansicht nur in der aktiven Hälfte, und nicht, solange ein Dialog, die Auswahl beim
 * Ziehen oder ein Overlay sie hält. Jeder Wechsel einer Quelle fragt neu (`useTerminalFocus`).
 */
export function useSessionFocus(inputs: FocusInputs, services: FocusServices) {
  const { dialogs, drag, overlays, mainView } = services
  const { terminal } = inputs
  /** „Umbenennen“ und die Suche behalten die Tastatur: Das Terminal nimmt sie ihnen nicht. */
  const holdsKeys = computed(() => dialogKeepsKeys(dialogs.open?.kind))
  const hasKeys = computed(() => inputs.sidebarActive() ?? mainView.hasKeys(inputs.sessionId()))

  /** Tastatur nur im Vollbild. */
  function activate(): void {
    if (!inputs.current() || !terminal.element) return
    const fullscreen = inputs.fullscreen()
    if (fullscreen) inputs.fit()
    const step = focusStep({
      fullscreen,
      // In der geteilten Ansicht gehört die Tastatur nur der aktiven Hälfte.
      hasKeys: hasKeys.value,
      startStepsHold: () => holdsFocus(inputs.target()?.closest('.fullscreen'), '.start-steps'),
      dialogHolds: holdsKeys.value,
      pickerOpen: drag.pickerOpen,
      covered: overlays.covered
    })
    if (step === 'blur') terminal.blur()
    else if (step === 'focus') terminal.focus()
  }

  const focus = useTerminalFocus(
    [
      inputs.fullscreen,
      inputs.target,
      inputs.sessionId,
      holdsKeys,
      () => drag.pickerOpen,
      () => overlays.top?.id,
      () => (inputs.sidebarActive() === undefined ? mainView.activePane : undefined),
      hasKeys,
      inputs.current,
      inputs.ended
    ],
    activate
  )
  return { ...focus, hasKeys }
}
