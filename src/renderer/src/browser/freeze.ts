/**
 * Einfrieren der Gastseite unter einer Fläche der App (design-studio/09, Spike 03):
 * `freeze` → Bild malen → `hide`; beim Aufdecken `thaw` und das Bild zwei Frames
 * später weg, damit die View schon wieder steht. Scheitert die Aufnahme (`busy`,
 * `hidden`, `crashed`, `timeout`), verschwindet die View ohne Bild (`conceal`).
 * Deckt die Fläche auf, bevor die Aufnahme kommt, taut der Tab gleich wieder auf.
 */
import type { BrowserReason } from '../../../shared/browser'

type Frozen = { frozenId: string; jpeg: Uint8Array } | { reason: BrowserReason }

export interface FreezeEffects {
  freeze(tabId: string): Promise<Frozen>
  hide(tabId: string, frozenId: string): void
  thaw(tabId: string): void
  /** Die View ohne Bild verbergen (Rechteck `shown: false`). */
  conceal(tabId: string): void
  /** Die View wieder an ihr Rechteck setzen. */
  reveal(tabId: string): void
  /** Das Bild über der Gastfläche zeigen; `undefined` nimmt es weg. */
  show(image: Uint8Array | undefined): void
  /** Wartet einen Frame (`requestAnimationFrame`). */
  frame(): Promise<void>
}

type State =
  | { kind: 'idle' }
  | { kind: 'freezing'; tabId: string; cancelled: boolean }
  | { kind: 'frozen'; tabId: string }
  | { kind: 'concealed'; tabId: string }

interface Freezer {
  /** Eine Fläche liegt über dem Tab. */
  cover(tabId: string): Promise<void>
  /** Die Fläche ist weg. */
  uncover(): Promise<void>
  /**
   * Neu einfrieren, solange die Fläche bleibt: Das Bild gehört zu einem älteren
   * Dokument (Markieren, design-studio/13). Auftauen, dann wieder einfrieren.
   */
  renew(tabId: string): Promise<void>
  readonly covered: boolean
}

export function createFreezer(effects: FreezeEffects): Freezer {
  let state: State = { kind: 'idle' }

  async function settle(tabId: string, frozen: Frozen): Promise<void> {
    const current = state
    if (current.kind !== 'freezing' || current.tabId !== tabId) return
    if (current.cancelled) {
      state = { kind: 'idle' }
      if (!('reason' in frozen)) effects.thaw(tabId)
      return
    }
    if ('reason' in frozen) {
      state = { kind: 'concealed', tabId }
      effects.conceal(tabId)
      return
    }
    state = { kind: 'frozen', tabId }
    effects.show(frozen.jpeg)
    await effects.frame()
    if (state.kind === 'frozen' && state.tabId === tabId) effects.hide(tabId, frozen.frozenId)
  }

  async function uncover(): Promise<void> {
    const current = state
    if (current.kind === 'freezing') {
      current.cancelled = true
      return
    }
    state = { kind: 'idle' }
    if (current.kind === 'concealed') effects.reveal(current.tabId)
    if (current.kind !== 'frozen') return
    effects.thaw(current.tabId)
    await effects.frame()
    await effects.frame()
    if (state.kind === 'idle') effects.show(undefined)
  }

  async function cover(tabId: string): Promise<void> {
    const current = state
    if (current.kind !== 'idle' && current.tabId === tabId) {
      // Wieder bedeckt, bevor die Aufnahme kam: Sie gilt doch.
      if (current.kind === 'freezing') current.cancelled = false
      return
    }
    // Ein anderer Tab ist jetzt sichtbar: den alten auftauen, den neuen einfrieren.
    if (current.kind === 'freezing') current.cancelled = true
    if (current.kind === 'frozen') effects.thaw(current.tabId)
    if (current.kind === 'concealed') effects.reveal(current.tabId)
    state = { kind: 'freezing', tabId, cancelled: false }
    await settle(tabId, await effects.freeze(tabId))
  }

  return {
    get covered() {
      return state.kind !== 'idle'
    },
    cover,
    uncover,
    async renew(tabId) {
      const current = state
      if (current.kind === 'idle' || current.kind === 'freezing' || current.tabId !== tabId) return
      state = { kind: 'idle' }
      if (current.kind === 'concealed') effects.reveal(tabId)
      else effects.thaw(tabId)
      await effects.frame()
      await effects.frame()
      if (state.kind === 'idle') await cover(tabId)
    }
  }
}
