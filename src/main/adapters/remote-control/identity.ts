/**
 * Adresse und Zertifikat des lokalen Servers. Zertifikat und Schlüssel bleiben unter `~/.minimap-remote/`; die gekoppelten
 * Geräte liegen im Profil (agenten-zugriff/59).
 */
import { X509Certificate } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { networkInterfaces } from 'node:os'
import { generate } from 'selfsigned'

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

export async function identity(folder: string, ips: string[]) {
  await mkdir(folder, { recursive: true, mode: 0o700 })
  const custom = await readFile(join(folder, 'cert.pem'), 'utf8').catch(() => undefined)
  const file = join(folder, 'local.pem')
  const pem = custom ?? (await readFile(file, 'utf8').catch(() => undefined))
  if (pem) {
    const cert = new X509Certificate(pem)
    const address = ips.find((ip) => cert.checkIP(ip))
    if (address && Date.parse(cert.validTo) > Date.now() && Date.parse(cert.validFrom) <= Date.now()) {
      return {
        address,
        cert: custom ?? cert.toString(),
        key: custom ? await readFile(join(folder, 'key.pem'), 'utf8') : pem,
        custom: !!custom
      }
    }
    if (custom) return undefined
  }
  const address = ips[0]
  if (!address) return undefined
  const pair = await generate([{ name: 'commonName', value: 'Minimap' }], {
    algorithm: 'sha256',
    keySize: 2048,
    extensions: [
      { name: 'basicConstraints', cA: false },
      { name: 'subjectAltName', altNames: [{ type: 7, ip: address }] }
    ]
  })
  await writeFile(file, pair.cert + '\n' + pair.private, { mode: 0o600 })
  return { address, cert: pair.cert, key: pair.private, custom: false }
}
