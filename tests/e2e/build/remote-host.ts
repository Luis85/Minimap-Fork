/**
 * Die Fernsteuerung der Testbuilds (Job 18): Server, Zertifikat und Handyseite sind echt, getrennt sind der Ordner des
 * Zertifikats (im Testprofil statt `~/.minimap-remote`), der Port (ein freier statt 47831) und die Adresse. Die Schleife
 * `127.0.0.1` gibt es auf jedem Rechner, und nichts lauscht während der Tests im Netz. Die Vorgabe steht nur in diesem
 * Bau: Die ausgelieferte App liest sie weder aus der Umgebung noch aus Argumenten.
 */
import { join } from 'node:path'
import { remoteHost } from '../../../src/main/app/remote-host'
import type { RemoteControl } from '../../../src/main/ports/remote-control'

const place = {
  // `profile.ts` prüft die Variable vorher.
  folder: join(process.env['MINIMAP_E2E_ROOT'] ?? '', 'remote-control'),
  addresses: ['127.0.0.1'],
  // Nach einem Neustart im selben Fall findet das Handy den Rechner nur unter demselben Port wieder.
  port: Number(process.env['MINIMAP_E2E_REMOTE_PORT'] ?? 0)
}

/** Ebenso der Server zu `minimap serve --remote`, mit eigenem Ordner und freiem Port. */
export const isolatedServed = (folder: string): RemoteControl => {
  const { addresses } = place
  return (chat, devices, certificate, log, invites) =>
    remoteHost(chat, devices, certificate, log, { folder, addresses, port: 0, served: true }, invites)
}

export const isolatedRemote: RemoteControl = (chat, devices, certificate, log, invites) =>
  remoteHost(chat, devices, certificate, log, place, invites)
