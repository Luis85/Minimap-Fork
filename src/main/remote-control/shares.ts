/**
 * Die eine Freigabe dieses Rechners: an, aus, Geräte und Einladungen. Sie gehört dem Kern, keinem Fenster und keinem
 * Terminal; solange sie läuft, fragt Minimap den Status der Sessions auch ohne Fenster ab.
 *
 * Sie läuft aus Gründen (remote-control/369): weil sie in der App eingeschaltet ist oder weil ein `serve --remote` offen
 * ist. Fällt nur einer weg, reißt keine Verbindung ab. Wer ausdrücklich ausschaltet, beendet sie für alle Gründe.
 *
 * Die Geräte gehören dem Kern (agenten-zugriff/59): Auflisten,
 * Entfernen und Rechte ändern geht auch, während sie aus ist, und ändern nur als Operation am Tor.
 */
import type { RemoteLaunch, RemoteReason, RemoteSettings, RemoteUnsaved } from '../../shared/remote/settings'
import type { Disposable } from '../ports/disposable'
import type { RemoteShare } from '../ports/remote-control'
import type { DeviceAdmin, RemoteSources } from './sources'

/** Beim Anmelden am Rechner steht das WLAN oft noch nicht: So oft und in diesem Abstand beginnt die Freigabe erneut. */
const LAUNCH_ATTEMPTS = 20
const LAUNCH_RETRY_MS = 15_000

export function remoteShares(sources?: RemoteSources) {
  const host = sources?.host
  /** `watching`: Solange die Freigabe läuft, fragt Minimap den Status der Sessions auch ohne Fenster ab. */
  type Slot = { stop: AbortController; share?: RemoteShare; watching?: Disposable | undefined }
  let slot: Slot | undefined
  /** Der laufende Beginn; wer dazukommt, wartet auf denselben. */
  let beginning: ReturnType<typeof begin> | undefined
  const reasons = new Set<RemoteReason>()
  const listeners = new Set<() => void>()
  const changed = (): void => [...listeners].forEach((listener) => listener())
  /** Der Beginn der App schaltet die Freigabe noch ein; endet, sobald jemand sie selbst ein- oder ausschaltet. */
  let launching = false
  /** Was der Dialog dazu sagt, solange die Freigabe aus ist. */
  let launchState: RemoteLaunch | undefined
  const devices = sources?.devices
  const certificate = sources?.certificate
  function stop(cause?: 'forgotten') {
    const previous = slot
    slot = undefined
    beginning = undefined
    reasons.clear()
    previous?.stop.abort()
    previous?.watching?.dispose()
    previous?.share?.dispose(cause)
    if (previous) changed()
  }
  function inspect() {
    const share = slot?.share
    return share
      ? {
          url: share.url,
          code: share.code,
          by: [...reasons],
          remembered: devices?.any() ?? false,
          details: share.details()
        }
      : { reason: 'off' as const, ...(launchState && { launch: launchState }) }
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
    if (!('reason' in answer) || answer.reason === 'not-found') return start('app')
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
    const left = sources?.allowances?.list() ?? []
    return {
      ...reply,
      ...(listed.length > 0 && { devices: listed }),
      ...(notices.length > 0 && { notices: [...notices] }),
      ...(left.length > 0 && { left }),
      unsaved: devices?.unsaved(),
      certificate: certificate?.waiting()
    }
  }
  async function answer(settings: RemoteSettings, admin: DeviceAdmin) {
    const { enabled, forget, inspect: query, invite: invites, device, save, takeBack } = settings
    if (save) await devices?.save()
    if (query || save) return inspect()
    if (takeBack) return sources?.allowances?.takeBack(takeBack) ? inspect() : ({ reason: 'unavailable' } as const)
    if (device) return manage(device, settings, admin)
    if (invites) return invite()
    launching = false
    launchState = undefined
    if (settings.certificate) return acceptCertificate(settings.certificate, admin)
    if (enabled) return start('app')
    if (forget) return forgetAll(admin)
    stop()
    return { reason: 'off' } as const
  }
  /** `invites`: Beginnt sie damit, öffnet sie gleich eine Einladung. */
  async function start(reason: RemoteReason, invites = true) {
    const added = !reasons.has(reason)
    // Vor dem Beginn: Fällt der andere Grund weg, während sie noch beginnt, läuft sie für diesen weiter.
    if (slot) reasons.add(reason)
    else beginning = begin(reason, invites)
    const reply = await beginning
    if (added && slot?.share && reasons.has(reason)) changed()
    return reply && 'reason' in reply ? reply : inspect()
  }
  async function begin(reason: RemoteReason, invites: boolean) {
    if (!host || !sources || !devices || !certificate) return { reason: 'unavailable' } as const
    const owner: Slot = { stop: new AbortController(), watching: sources.gate.keepWatching() }
    slot = owner
    reasons.add(reason)
    const current = () => slot === owner
    // Vor dem Server: Was nur im Bestand steht und nicht im Journal, kommt nicht herein (E169).
    await devices.check()
    if (!current()) return { reason: 'off' } as const
    const chat = sources.gate.connect(owner.stop.signal)
    if (!invites)
      await sources.gate.prepare?.().catch((error: unknown) => sources.log.error('remote-control.launch.list', error))
    if (!current()) return { reason: 'off' } as const
    const result = await host(chat, devices, certificate, sources.log, invites)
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
  /**
   * Schaltet die Freigabe mit der App ein (`remoteControlAutoStart`). Eine Einladung öffnet sich dabei nie: Niemand muss
   * vor dem Rechner sitzen, und der Code stünde nach jedem Start offen.
   */
  async function launch() {
    launching = true
    launchState = 'waiting'
    await sources?.launch?.opened
    for (let left = LAUNCH_ATTEMPTS; left && launching; left--) {
      const reply = await start('app', false)
      if (!('reason' in reply)) launchState = undefined
      if (!launching || !('reason' in reply) || reply.reason === 'off') break
      if (reply.reason !== 'network' || left === 1) {
        sources?.log.warn('remote-control.launch', { reason: reply.reason })
        launchState = reply.reason
        break
      }
      await sources?.launch?.wait(LAUNCH_RETRY_MS)
    }
    launching = false
  }
  return {
    change,
    /** Ein Fehler dabei steht nur im Protokoll. */
    launch: () => launch().catch((error: unknown) => sources?.log.error('remote-control.launch', error)),
    /** Schaltet sie aus diesem Grund ein, ohne Einladung; läuft sie schon, bekommt sie nur den Grund dazu. */
    join: (reason: RemoteReason) => start(reason, false),
    /** Dieser Grund fällt weg; ohne einen weiteren endet sie. */
    leave(reason: RemoteReason) {
      if (!reasons.delete(reason)) return
      if (reasons.size) changed()
      else stop()
    },
    /** Meldet, wenn sie beginnt oder endet und wenn sich ihre Gründe ändern. */
    onChange(listener: () => void) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    inspect,
    dispose() {
      launching = false
      stop()
    }
  }
}
