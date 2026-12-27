/**
 * Ersatz für die Eingabe am Terminal (`src/main/ports/terminal-input.ts`): `type` ist eine Zeile, `before` was `discard`
 * vor der nächsten Frage findet.
 */
import type { TerminalInput, TypedBefore } from '@src/main/ports/terminal-input'

export function fakeTerminalInput() {
  let heard: Parameters<TerminalInput['lines']>[0] | undefined
  let before: TypedBefore = 'nothing'
  let hold: Promise<void> | undefined
  const input: TerminalInput = {
    async discard() {
      await hold
      const found = before
      if (found !== 'ended') before = 'nothing'
      return found
    },
    lines(by) {
      heard = by
      return { dispose: () => void (heard = heard === by ? undefined : heard) }
    }
  }
  return {
    input,
    /** Liest gerade jemand? Sonst zählt nichts, was getippt wird. */
    reads: () => heard !== undefined,
    type: (text: string) => heard?.line(text),
    end() {
      before = 'ended'
      const by = heard
      heard = undefined
      by?.end()
    },
    typedBefore: (found: TypedBefore) => void (before = found),
    /** Hält das Verwerfen auf, bis `until` erfüllt ist. */
    holdDiscard: (until: Promise<void>) => void (hold = until)
  }
}
