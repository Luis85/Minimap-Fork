/**
 * Eine Arbeit, die Schritte meldet und mit einem Ergebnis endet, als Quelle eines Stroms (workflow-board/84): Lehnt sie ab,
 * bevor der erste Schritt kommt, ist das der Grund des Aufrufs. Danach ist der Stand der letzte Schritt, jeder weitere und
 * am Ende das Ergebnis eine Änderung, und der Strom endet von selbst.
 *
 * Das Ergebnis kommt immer als Änderung nach einem Stand, nie in ihm: Fiel der Leser zurück und liest den Stand neu, kommt
 * es noch einmal.
 */
import { Failed } from '../../shared/failure'
import type { StreamSource } from './operation-stream'

/** `step` meldet einen Schritt; `last` ist das Ergebnis. */
type Work<Step, Last, Refused> = (step: (value: Step) => void) => Promise<{ last: Last } | Refused>

export async function workStream<Step, Last, Refused extends { reason: string }>(
  work: Work<Step, Last, Refused>
): Promise<StreamSource<Step, Step | Last> | Refused> {
  let seq = 0
  let now: { value: Step } | undefined
  let over: { last: Last } | 'failed' | undefined
  let listener: ((change: { seq: number; value: Step | Last }) => void) | undefined
  let ending: ((how: 'finished' | 'failed') => void) | undefined
  let started = (): void => undefined
  const first = new Promise<undefined>((resolve) => (started = () => resolve(undefined)))

  function tellEnd(): void {
    if (!over) return
    if (over === 'failed') return ending?.('failed')
    seq += 1
    listener?.({ seq, value: over.last })
    ending?.('finished')
  }

  const ran = work((value) => {
    now = { value }
    seq += 1
    listener?.({ seq, value })
    started()
  })
  // Ein Wurf vor dem ersten Schritt trifft den Aufruf, danach endet der Strom damit.
  void ran.then(
    (answer) => {
      over = 'reason' in answer ? 'failed' : answer
      tellEnd()
    },
    () => {
      over = 'failed'
      tellEnd()
    }
  )
  const early = await Promise.race([first, ran])
  if (early && 'reason' in early) return early
  return {
    snapshot() {
      // Eine Arbeit, die ohne einen Schritt fertig wurde: `operation-failed`.
      if (!now) throw new Failed('unexpected')
      // Erst der Stand, dann das Ergebnis: Was davor gemeldet wird, gilt als darin enthalten.
      if (over) queueMicrotask(tellEnd)
      return { seq, value: now.value }
    },
    subscribe(next) {
      listener = next
      return { dispose: () => void (listener = undefined) }
    },
    onEnd(next) {
      ending = next
      return { dispose: () => void (ending = undefined) }
    }
  }
}
