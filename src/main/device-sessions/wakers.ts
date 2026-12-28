/**
 * Wer in diesem Kern einen Chat weckt und die Wünsche seines Agenten annimmt (remote-control/365). App und Server können
 * im selben Kern zugleich freigeben, und beide lesen denselben Bestand: Ohne diese Regel ginge jede Weckung zweimal ab. Es
 * gilt die Freigabe, die am längsten läuft und das Projekt offen hat; endet sie, übernimmt die nächste.
 */
import type { Disposable } from '../ports/disposable'
import type { Wakes } from './wakes'

export interface Waker {
  /** Ob die Freigabe läuft und dieses Projekt zeigt. */
  covers(root: string): boolean
  wakes: Wakes
}

export function createWakers() {
  const all: Waker[] = []
  const of = (root: string): Wakes | undefined => all.find((one) => one.covers(root))?.wakes
  /** Alle sehen nach, ohne Angabe nur, wem sie jetzt folgen. */
  const nudge = (session?: string): void => [...all].forEach(({ wakes }) => wakes.nudge(session))
  return {
    /** Das Wecken, das für dieses Projekt gilt; ohne laufende Freigabe keines. */
    of,
    nudge,
    join(waker: Waker): Disposable {
      all.push(waker)
      return {
        dispose() {
          const at = all.indexOf(waker)
          if (at < 0) return
          all.splice(at, 1)
          nudge()
        }
      }
    }
  }
}
export type Wakers = ReturnType<typeof createWakers>
