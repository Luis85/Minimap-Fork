/**
 * Koppeln am lokalen Server: die Einladung mit ihrem Code davor, dahinter die Geräte des Kerns (`PairedDevices`). Was
 * gekoppelt ist und was es darf, entscheidet nur der Kern (agenten-zugriff/59).
 */
import { timingSafeEqual } from 'node:crypto'
import type { PairedDevices } from '../../ports/remote-control'
import { sha256OfText } from '../node-hash'
import { invitations } from './invitation'
import { pairingLog, type RemoteLog } from './pairing-log'

/** Vergleicht in fester Zeit: Die Dauer verrät nichts über den Code. */
const matches = (value: string, code: string) =>
  timingSafeEqual(Buffer.from(sha256OfText(value)), Buffer.from(sha256OfText(code)))

/** Die Geräte `devices` mit der Einladung des Profils `id`. Fehlversuche und Enden der Einladung nennt `log`; ohne
 * `invites` öffnet sie sich nicht von selbst. */
export function pairing(devices: PairedDevices, id: string, log?: RemoteLog, invites = true) {
  const notes = pairingLog(log)
  const invitation = invitations(notes)
  if (invites && !devices.any()) invitation.open()
  return {
    /** Unter diesem Namen merkt sich die Handyseite ihren Zugang. */
    scope: sha256OfText(id),
    invitation: invitation.current,
    invite: invitation.open,
    /** Beendet eine offene Einladung; die Geräte bleiben, wie sie sind. */
    close: (cause: 'forgotten' | 'stopped' = 'stopped') => invitation.end(cause),
    allows: (token: string) => !!devices.recognize(token),
    idOf: (token: string) => devices.recognize(token)?.id,
    label: (token: string) => devices.recognize(token)?.id.slice(0, 6),
    controls: (token: string) => !!devices.recognize(token)?.control,
    starts: (token: string) => !!devices.recognize(token)?.start,
    onChange: devices.onChange,
    /**
     * Das Zugangsgeheimnis für den Code der offenen Einladung, sonst nichts; `not-saved`: Der Code stimmte, das Gerät ließ
     * sich aber nicht festhalten und ist nicht gekoppelt. `sender` steht nur im Protokoll.
     */
    async exchange(input: string, name = '', sender = ''): Promise<string | undefined | { reason: 'not-saved' }> {
      const code = invitation.check()
      if (!code) return void notes.uninvited(sender)
      if (!input) return void notes.uncounted(sender, 'no-code')
      if (!matches(input, code)) return void invitation.wrongCode(sender)
      if (devices.full()) return void notes.uncounted(sender, 'full')
      // Vor dem Speichern: Derselbe Code koppelt währenddessen kein zweites Gerät.
      invitation.take()
      const paired = await devices.pair(name)
      notes.ended('token' in paired ? 'paired' : 'not-saved', sender)
      return 'token' in paired ? paired.token : { reason: 'not-saved' }
    }
  }
}
