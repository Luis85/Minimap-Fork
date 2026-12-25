/** Fehlversuche beim Koppeln und das Ende jeder Einladung, im Protokoll der App: nie mit dem Code. */
import type { Logger } from '../../ports/logger'

export type RemoteLog = Pick<Logger, 'info' | 'warn' | 'error'>

/** `full`: der Code stimmt, aber es sind schon so viele Geräte gekoppelt, wie es höchstens geben darf. */
type Failure = 'wrong-code' | 'no-code' | 'full'

/**
 * Womit eine Einladung endete. `not-saved`: der Code stimmte, das Gerät ließ sich aber nicht speichern und ist nicht
 * gekoppelt. `forgotten`: Der Nutzer entfernte alle Geräte. `stopped`: Die Freigabe endete.
 */
export type InvitationEnd = 'wrong-codes' | 'paired' | 'not-saved' | 'expired' | 'replaced' | 'forgotten' | 'stopped'

export type PairingLog = ReturnType<typeof pairingLog>

const OPERATION = 'remote-control.pairing'
const REFUSAL_EVERY_MS = 60_000

export function pairingLog(log?: RemoteLog) {
  const refusals = new Map<string, number>()
  return {
    /** Ein Fehlversuch bei offener Einladung; jeder bekommt seine Zeile. `left`: wie viele falsche Codes sie noch erlaubt. */
    failed(sender: string, reason: Failure, more: { left?: number } = {}) {
      log?.warn(OPERATION, { reason, sender, ...more })
    },
    /** `sender` fehlt, wo niemand anfragte. */
    ended(cause: InvitationEnd, sender?: string) {
      const level = cause === 'wrong-codes' ? 'warn' : 'info'
      log?.[level](OPERATION, { reason: 'invitation-ended', cause, ...(sender !== undefined && { sender }) })
    },
    /** Ein Versuch ohne offene Einladung: je Absender höchstens eine Zeile je Minute, denn nichts begrenzt sie. */
    uninvited(sender: string) {
      const now = Date.now()
      for (const [other, at] of refusals) if (now - at >= REFUSAL_EVERY_MS) refusals.delete(other)
      if (refusals.has(sender)) return
      refusals.set(sender, now)
      log?.warn(OPERATION, { reason: 'no-invitation', sender })
    },
    unsaved(error: unknown) {
      log?.error('remote-control.devices.write', error)
    }
  }
}
