/**
 * Einfrieren der Gastseite unter einer Fläche der App (design-studio/09, Spike 03):
 * `freeze` → Bild malen → `hide`; beim Aufdecken `thaw` und das Bild zwei Frames
 * später weg, damit die View schon wieder steht. Scheitert die Aufnahme (`busy`,
 * `hidden`, `crashed`, `timeout`), verschwindet die View ohne Bild (`conceal`).
 * Eine frisch geöffnete Seite hat vielleicht noch nichts gemalt; dann folgen weitere Versuche.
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
  /** Wartet zwischen zwei Versuchen, bis die Seite gemalt haben kann. */
  pause(): Promise<void>
}

/** `outdated`: Während der Aufnahme sollte neu eingefroren werden; das folgt gleich danach. */
type Freezing = { kind: 'freezing'; tabId: string; cancelled: boolean; outdated: boolean }

type State = { kind: 'idle' } | Freezing | { kind: 'frozen'; tabId: string } | { kind: 'concealed'; tabId: string }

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

/** So oft wird eine Seite aufgenommen, die noch nichts gemalt hat. */
const MAX_ATTEMPTS = 10

export function createFreezer(effects: FreezeEffects): Freezer {
  let state: State = { kind: 'idle' }
  /** Je Tab höchstens eine Aufnahme unterwegs; ein Tab, der vorher wieder vorne ist, übernimmt sie. */
  const pending = new Map<string, Freezing>()
  /** Der Tab, über dem gerade eine Fläche liegen soll; `renew` wartet dazwischen und fragt danach noch einmal. */
  let wanted: string | undefined
  /** Ein Bild liegt über der Gastfläche. */
  let painted = false

  function paint(image: Uint8Array | undefined): void {
    painted = image !== undefined
    effects.show(image)
  }

  /** Die Aufnahme; ohne Inhalt oder gescheitert noch einmal, solange die Fläche darüber liegt. */
  async function capture(attempt: Freezing): Promise<Frozen> {
    const { tabId } = attempt
    for (let left = MAX_ATTEMPTS - 1; ; left--) {
      const frozen = await effects.freeze(tabId)
      if ('reason' in frozen ? frozen.reason !== 'failed' : frozen.jpeg.length > 0) return frozen
      if (!('reason' in frozen)) effects.thaw(tabId)
      if (left === 0 || state !== attempt || attempt.cancelled) return { reason: 'failed' }
      await effects.pause()
    }
  }

  async function settle(attempt: Freezing, frozen: Frozen): Promise<void> {
    pending.delete(attempt.tabId)
    if (state !== attempt || attempt.cancelled) return dropped(attempt, frozen)
    const { tabId } = attempt
    if ('reason' in frozen) {
      state = { kind: 'concealed', tabId }
      effects.conceal(tabId)
      // Ein Bild des vorigen Tabs oder Dokuments gehört nicht zu dieser Seite.
      if (painted) paint(undefined)
      return
    }
    state = { kind: 'frozen', tabId }
    paint(frozen.jpeg)
    await effects.frame()
    if (state.kind === 'frozen' && state.tabId === tabId) effects.hide(tabId, frozen.frozenId)
  }

  /**
   * Die Aufnahme kam, als die Fläche schon weg oder ein anderer Tab vorne war:
   * Der Tab taut auf, sonst bliebe er im Host eingefroren (`busy` bei jedem
   * weiteren Einfrieren). Ist nichts mehr bedeckt, geht auch das Bild.
   */
  async function dropped(attempt: Freezing, frozen: Frozen): Promise<void> {
    if (state === attempt) state = { kind: 'idle' }
    if (!('reason' in frozen)) effects.thaw(attempt.tabId)
    if (state.kind !== 'idle' || !painted) return
    await effects.frame()
    await effects.frame()
    if (state.kind === 'idle') paint(undefined)
  }

  async function uncover(): Promise<void> {
    wanted = undefined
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
    if (state.kind === 'idle') paint(undefined)
  }

  async function cover(tabId: string): Promise<void> {
    wanted = tabId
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
    const waiting = pending.get(tabId)
    if (waiting) {
      // Seine Aufnahme läuft noch: Sie gilt wieder, eine zweite gäbe `busy`.
      waiting.cancelled = false
      state = waiting
      return
    }
    const attempt: Freezing = { kind: 'freezing', tabId, cancelled: false, outdated: false }
    state = attempt
    pending.set(tabId, attempt)
    await settle(attempt, await capture(attempt))
    if (attempt.outdated && wanted === tabId) await renew(tabId)
  }

  async function renew(tabId: string): Promise<void> {
    const current = state
    if (current.kind === 'idle' || current.tabId !== tabId) return
    if (current.kind === 'freezing') {
      current.outdated = true
      return
    }
    state = { kind: 'idle' }
    if (current.kind === 'concealed') effects.reveal(tabId)
    else effects.thaw(tabId)
    await effects.frame()
    await effects.frame()
    if (state.kind !== 'idle') return
    if (wanted === tabId) await cover(tabId)
    else if (painted) paint(undefined)
  }

  return {
    get covered() {
      return state.kind !== 'idle'
    },
    cover,
    uncover,
    renew
  }
}
