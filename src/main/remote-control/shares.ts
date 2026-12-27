/**
 * Die eine Freigabe dieses Rechners: an, aus, Geräte und Einladungen. Sie gehört keinem Fenster; solange sie läuft,
 * fragt Minimap den Status der Sessions auch ohne Fenster ab. Die Geräte gehören dem Kern (agenten-zugriff/59): Auflisten,
 * Entfernen und Rechte ändern geht auch, während sie aus ist, und ändern nur als Operation am Tor.
 */
import type { RemoteSettings, RemoteUnsaved } from '../../shared/remote'
import type { Disposable } from '../ports/disposable'
import type { RemoteControl, RemoteShare } from '../ports/remote-control'
import type { NativeSessions } from '../sessions'
import type { ContextGate } from '../work-contexts'
import { directory } from './directory'
import type { DeviceAdmin, RemoteSources } from './sources'

export function remoteShares(
  host: RemoteControl | undefined,
  sessions: NativeSessions,
  sources?: RemoteSources,
  gate?: ContextGate
) {
  /** `watching`: Solange die Freigabe läuft, fragt Minimap den Status der Sessions auch ohne Fenster ab. */
  type Slot = { share?: RemoteShare; watching?: Disposable | undefined }
  let slot: Slot | undefined
  const devices = sources?.devices
  const certificate = sources?.certificate
  function stop(cause?: 'forgotten') {
    const previous = slot
    slot = undefined
    previous?.watching?.dispose()
    previous?.share?.dispose(cause)
  }
  function inspect() {
    const share = slot?.share
    return share
      ? {
          url: share.url,
          code: share.code,
          remembered: devices?.any() ?? false,
          details: share.details()
        }
      : ({ reason: 'off' } as const)
  }
  /** Entfernt das Gerät oder ändert seine Rechte, über das Tor; ein Gerät, das es nicht mehr gibt, ist schon entfernt. */
  async function manage(device: string, { control, start: starts }: RemoteSettings, admin: DeviceAdmin) {
    const removes = control === undefined && starts === undefined
    const answer = removes ? await admin.revoke(device) : await admin.setRights({ device, control, start: starts })
    if (!('reason' in answer) || answer.reason === 'not-found') return inspect()
    if (answer.reason === 'write-failed')
      return { reason: removes ? 'removal-unsaved' : 'right-unsaved' } as const satisfies RemoteUnsaved
    const refused = answer.reason === 'not-recorded' || answer.reason === 'not-saved'
    return { reason: refused ? 'right-not-granted' : 'unavailable' } as const
  }
  async function forgetAll(admin: DeviceAdmin) {
    // Vor dem Entzug: So koppelt der offene Code währenddessen kein Gerät mehr.
    stop('forgotten')
    const answer = await admin.revokeAll()
    if (!('reason' in answer)) return { reason: 'off' } as const
    return { reason: answer.reason === 'write-failed' ? 'removal-unsaved' : 'unavailable' } as const
  }
  /** Übernimmt das Zertifikat und schaltet ein; wartet inzwischen ein anderes, fragt das Einschalten danach. */
  async function acceptCertificate(fingerprint: string, admin: DeviceAdmin) {
    const answer = await admin.acceptCertificate(fingerprint)
    if (!('reason' in answer) || answer.reason === 'not-found') return start()
    const isUnsaved = answer.reason === 'not-recorded' || answer.reason === 'not-saved'
    return { reason: isUnsaved ? 'certificate-not-saved' : 'unavailable' } as const
  }
  function invite() {
    slot?.share?.invite()
    return inspect()
  }
  /**
   * Jede Antwort nennt den Bestand: die Geräte, was darin nicht gilt, den Entzug, der nicht gespeichert ist, und das
   * Zertifikat, das auf die Bestätigung des Besitzers wartet. Kein Fenster muss sich etwas davon merken. `admin` fragt das Tor für das rufende Fenster.
   */
  async function change(settings: RemoteSettings, admin: DeviceAdmin) {
    const reply = await answer(settings, admin)
    const listed = devices?.list() ?? []
    const notices = devices?.notices() ?? []
    return {
      ...reply,
      ...(listed.length > 0 && { devices: listed }),
      ...(notices.length > 0 && { notices: [...notices] }),
      unsaved: devices?.unsaved(),
      certificate: certificate?.waiting()
    }
  }
  async function answer(settings: RemoteSettings, admin: DeviceAdmin) {
    const { enabled, forget, inspect: query, invite: invites, device, save } = settings
    if (save) await devices?.save()
    if (query || save) return inspect()
    if (device) return manage(device, settings, admin)
    if (settings.certificate) return acceptCertificate(settings.certificate, admin)
    if (invites) return invite()
    if (enabled) return start()
    if (forget) return forgetAll(admin)
    stop()
    return { reason: 'off' } as const
  }
  async function start() {
    if (slot) return inspect()
    if (!host || !sources || !devices || !certificate) return { reason: 'unavailable' } as const
    const owner: Slot = { watching: sources.list.keepWatching() }
    slot = owner
    const current = () => slot === owner
    // Vor dem Server: Was nur im Bestand steht und nicht im Journal, kommt nicht herein (E169).
    await devices.check()
    if (!current()) return { reason: 'off' } as const
    const result = await host(directory(sessions, sources, current, gate), devices, certificate, sources.log)
    if ('reason' in result) {
      if (current()) stop()
      return result
    }
    if (!current()) {
      result.dispose()
      return { reason: 'off' } as const
    }
    owner.share = result
    return inspect()
  }
  return { change, dispose: () => stop() }
}
