import { platform } from '../adapters/platform'
import { join } from 'node:path'
import { app, nativeImage } from 'electron'
import icon from '../../../build/icon.png?asset'
import { serveRemote, type RemotePlace } from '../adapters/remote-control'
import type { CertificateTrust, PairedDevices, RemoteChat, RemoteControl } from '../ports/remote-control'

/** Von `scripts/dev/serve.mjs --probe`. */
const PROBE_ARGUMENT = '--serve-probe'
const PROBE_PORT = 47832

/**
 * Die Probe aus dem Quellstand (`npm run serve -- --probe`, remote-control/147) läuft neben der App des Nutzers: eigener
 * Port, Zertifikat und Schlüssel im eigenen Profil. Eine ausgelieferte App überliest das Argument.
 */
export function probePlace(args: readonly string[]): Partial<RemotePlace> | undefined {
  if (!args.includes(PROBE_ARGUMENT) || app.isPackaged) return undefined
  return { folder: join(app.getPath('userData'), 'remote-control'), port: PROBE_PORT }
}

/** `place`: eigener Ordner, eigene Adresse und eigener Port; nur der E2E-Bau gibt ihn an, die App nimmt die Vorgaben. Ohne `log` nur die Probe. */
export function remoteHost(
  chat: RemoteChat,
  devices: PairedDevices,
  certificate: CertificateTrust,
  log?: Parameters<RemoteControl>[3],
  place?: Partial<RemotePlace>,
  invites?: boolean
): ReturnType<RemoteControl> {
  const source = nativeImage.createFromPath(icon)
  const icons = (size: number) => source.resize({ width: size, height: size }).toPNG()
  return serveRemote({ chat, devices, certificate, log, invites }, icons, platform.id, place)
}
