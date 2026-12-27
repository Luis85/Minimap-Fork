/**
 * Adresse und Zertifikat des lokalen Servers. Zertifikat und Schlüssel bleiben unter `~/.minimap-remote/`; die gekoppelten
 * Geräte liegen im Profil (agenten-zugriff/59), ebenso der Fingerabdruck, an dem ein fremder Wechsel auffällt
 * (agenten-zugriff/63); ob der Server mit diesem Zertifikat startet, entscheidet der Kern.
 */
import { X509Certificate } from 'node:crypto'
import { mkdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { networkInterfaces } from 'node:os'
import { generate } from 'selfsigned'
import type { PresentedCertificate } from '../../ports/remote-control'
import { tightenPrivateFile, tightenPrivateFolder, writePrivateFile } from '../private-file'

export function privateAddress(ip: string) {
  return /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip)
}

export function addresses() {
  return Object.entries(networkInterfaces())
    .flatMap(([name, items]) =>
      (items ?? [])
        .filter((info) => info.family === 'IPv4' && !info.internal && privateAddress(info.address))
        .map((info) => ({ address: info.address, name }))
    )
    .sort(
      (a, b) =>
        Number(/virtual|vEthernet|docker|vmware|vbox|wsl/i.test(a.name)) -
        Number(/virtual|vEthernet|docker|vmware|vbox|wsl/i.test(b.name))
    )
    .map((info) => info.address)
}

/** Was der Server vorzeigt, und was davon noch nicht auf der Platte steht. */
interface Identity {
  address: string
  cert: string
  key: string
  /** Hinterlegt als `cert.pem`. */
  custom: boolean
  fingerprint: string
  /** Nur bei einem eben erzeugten: der Fingerabdruck des abgelaufenen oder zur Adresse nicht passenden davor. */
  replaces?: string
  /** Nur bei einem eben erzeugten: schreibt es nach `local.pem`. */
  keep?: PresentedCertificate['keep']
}

const fits = (cert: X509Certificate, address: string | undefined): address is string =>
  address !== undefined && Date.parse(cert.validTo) > Date.now() && Date.parse(cert.validFrom) <= Date.now()

/**
 * Das Zertifikat für eine der Adressen: das hinterlegte, das zuletzt erzeugte oder ein neues. Ein neues steht erst nach
 * `keep` auf der Platte. Der Ordner gehört nur dem Konto (A26).
 */
export async function identity(folder: string, ips: string[]): Promise<Identity | undefined> {
  await mkdir(folder, { recursive: true, mode: 0o700 })
  await tightenPrivateFolder(folder)
  const custom = await readFile(join(folder, 'cert.pem'), 'utf8').catch(() => undefined)
  const file = join(folder, 'local.pem')
  if (custom === undefined) await tightenPrivateFile(file)
  const pem = custom ?? (await readFile(file, 'utf8').catch(() => undefined))
  const old = pem ? new X509Certificate(pem) : undefined
  if (pem && old) {
    const address = ips.find((ip) => old.checkIP(ip))
    if (fits(old, address)) {
      return {
        address,
        cert: custom ?? old.toString(),
        key: custom ? await readFile(join(folder, 'key.pem'), 'utf8') : pem,
        custom: !!custom,
        fingerprint: old.fingerprint256
      }
    }
    if (custom) return undefined
  }
  const address = ips[0]
  return address === undefined ? undefined : generated(address, file, old?.fingerprint256)
}

async function generated(address: string, file: string, replaces: string | undefined): Promise<Identity> {
  const { cert, private: key } = await generate([{ name: 'commonName', value: 'Minimap' }], {
    algorithm: 'sha256',
    keySize: 2048,
    extensions: [
      { name: 'basicConstraints', cA: false },
      { name: 'subjectAltName', altNames: [{ type: 7, ip: address }] }
    ]
  })
  return {
    ...{ address, cert, key, custom: false },
    fingerprint: new X509Certificate(cert).fingerprint256,
    ...(replaces !== undefined && { replaces }),
    keep: () => writePrivateFile(file, cert + '\n' + key)
  }
}
