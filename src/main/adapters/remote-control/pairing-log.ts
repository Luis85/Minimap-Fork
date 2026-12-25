/** Was beim Koppeln misslang, im Protokoll der App: mit der Adresse des Absenders, nie mit dem Code. */
import type { Logger } from '../../ports/logger'

export type RemoteLog = Pick<Logger, 'info' | 'warn' | 'error'>

/** `full`: der Code stimmt, aber es sind schon so viele Geräte gekoppelt, wie es höchstens geben darf. */
type Refusal = 'no-invitation' | 'no-code' | 'full'

const OPERATION = 'remote-control.pairing'
const REFUSAL_EVERY_MS = 60_000

export function pairingLog(log?: RemoteLog) {
  const refusals = new Map<string, number>()
  return {
    /** `left`: wie viele falsche Codes die Einladung noch erlaubt; mit dem letzten endet sie. */
    wrongCode(sender: string, left: number) {
      log?.warn(OPERATION, { reason: 'wrong-code', sender, left })
      if (!left) log?.warn(OPERATION, { reason: 'invitation-ended', cause: 'wrong-codes', sender })
    },
    paired(sender: string) {
      log?.info(OPERATION, { reason: 'invitation-ended', cause: 'paired', sender })
    },
    /** Je Absender höchstens eine Zeile je Minute: Diese Versuche begrenzt keine Einladung. */
    refused(sender: string, reason: Refusal) {
      const now = Date.now()
      for (const [other, at] of refusals) if (now - at >= REFUSAL_EVERY_MS) refusals.delete(other)
      if (refusals.has(sender)) return
      refusals.set(sender, now)
      log?.warn(OPERATION, { reason, sender })
    },
    unsaved(error: unknown) {
      log?.error('remote-control.devices.write', error)
    }
  }
}
