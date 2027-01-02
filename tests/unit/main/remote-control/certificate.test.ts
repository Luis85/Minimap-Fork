// Das Zertifikat von Remote Control vom Einschalten bis zum Server (agenten-zugriff/63): Server, Ordner des Kontos und
// Zertifikate sind echt, Bestand, Journal und Fingerabdruck des Profils liegen im Speicher. Bestätigt wird über das Tor.
import { X509Certificate } from 'node:crypto'
import { copyFile, mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { generate } from 'selfsigned'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { serveRemote } from '@src/main/adapters/remote-control'
import { pairOne } from '@tests/support/device-stock'
import { shareable } from './computer'

// Nur `rename` ist ersetzbar: So scheitert es unter Windows, wenn ein anderes Programm `local.pem` offen hält.
vi.mock(import('node:fs/promises'), async (original) => {
  const real = await original()
  return { ...real, rename: vi.fn(real.rename) }
})

let root: string
let folder: string
let local: string
const cleanups: (() => unknown)[] = []
const on = { enabled: true }
const off = { enabled: false }
const DAY = 86_400_000

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'minimap-certificate-'))
  folder = join(root, 'remote')
  local = join(folder, 'local.pem')
  await mkdir(join(root, 'phone', 'assets'), { recursive: true })
  await writeFile(join(root, 'phone', 'index.html'), '<html></html>')
  await writeFile(join(root, 'phone', 'assets', 'index.js'), 'export {}')
})
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup()
  await rm(root, { recursive: true, force: true })
})

/** Ein Profil des Kontos; alle teilen `folder`. */
async function profile() {
  const { shares, host, stock } = shareable()
  await stock.devices.start()
  const place = { pageRoot: join(root, 'phone'), folder, addresses: ['127.0.0.1'], port: 0 }
  host.mockImplementation((chat, devices, certificate, log) =>
    serveRemote({ chat, devices, certificate, log }, () => Buffer.of(), 'linux', place)
  )
  cleanups.push(() => shares.dispose())
  /** Schaltet ein; läuft der Server, kommt der Fingerabdruck, den er vorzeigt, sonst die Antwort. */
  async function turnOn(settings: Parameters<typeof shares.change>[0] = on) {
    const reply = await shares.change(settings)
    return 'url' in reply ? reply.details.fingerprint : reply
  }
  const lines = () => stock.entries.entries.filter(({ kind }) => kind.startsWith('certificate-'))
  return { shares, stock, turnOn, lines }
}

const fingerprintIn = async (file: string) => new X509Certificate(await readFile(file, 'utf8')).fingerprint256

/** Ein Zertifikat von außerhalb, gültig bis `until`. */
async function foreign(until = Date.now() + DAY) {
  const { cert, private: key } = await generate([{ name: 'commonName', value: 'Fremd' }], {
    ...{ algorithm: 'sha256', keySize: 2048 },
    notBeforeDate: new Date(until - 2 * DAY),
    notAfterDate: new Date(until),
    extensions: [{ name: 'subjectAltName', altNames: [{ type: 7, ip: '127.0.0.1' }] }]
  })
  return { cert, key, pem: cert + '\n' + key, fingerprint: new X509Certificate(cert).fingerprint256 }
}

it('merkt sich beim ersten Start den Fingerabdruck im Profil und startet damit wieder', async () => {
  const { shares, stock, turnOn, lines } = await profile()
  const first = await turnOn()
  expect(first).toBe(await fingerprintIn(local))
  expect(stock.known.stored).toBe(first)
  await pairOne(stock.devices)
  await shares.change(off)
  expect(await turnOn()).toBe(first)
  expect(lines()).toEqual([])
})

it.each(['eine ersetzte local.pem', 'ein hinterlegtes cert.pem'])(
  '%s startet nicht, bis der Besitzer genau dieses Zertifikat bestätigt; das steht im Journal',
  async (kind) => {
    const { shares, stock, turnOn, lines } = await profile()
    const known = await turnOn()
    await shares.change(off)
    const swapped = await foreign()
    const custom = kind !== 'eine ersetzte local.pem'
    if (custom) {
      await writeFile(join(folder, 'cert.pem'), swapped.cert)
      await writeFile(join(folder, 'key.pem'), swapped.key)
    } else await writeFile(local, swapped.pem)

    const certificate = { fingerprint: swapped.fingerprint, custom, known }
    expect(await turnOn()).toEqual({ reason: 'certificate-changed', certificate })
    // Ohne Bestätigung bleibt es dabei, auch beim zweiten Versuch und in jedem anderen Fenster.
    expect(await turnOn()).toMatchObject({ reason: 'certificate-changed' })
    expect(await turnOn({ ...on, inspect: true })).toEqual({ reason: 'off', certificate })
    expect([stock.known.stored, lines()]).toEqual([known, []])

    expect(await turnOn({ ...on, certificate: swapped.fingerprint })).toBe(swapped.fingerprint)
    expect(lines()).toMatchObject([{ kind: 'certificate-confirmed', fingerprint: swapped.fingerprint }])
    await shares.change(off)
    expect(await turnOn()).toBe(swapped.fingerprint)
  }
)

it('eine Bestätigung für ein Zertifikat, das inzwischen ausgetauscht ist, startet nichts', async () => {
  const { shares, stock, turnOn } = await profile()
  const known = await turnOn()
  await shares.change(off)
  const [seen, next] = [await foreign(), await foreign()]
  await writeFile(local, seen.pem)
  await turnOn()
  await writeFile(local, next.pem)
  // Bestätigt wird das gesehene; vor dem Server liegt schon das nächste.
  expect(await turnOn({ ...on, certificate: seen.fingerprint })).toMatchObject({
    reason: 'certificate-changed',
    certificate: { fingerprint: next.fingerprint }
  })
  expect(await turnOn({ ...on, certificate: known as string })).toMatchObject({ reason: 'certificate-changed' })
  expect(stock.known.stored).toBe(seen.fingerprint)
})

it('erneuert das eigene abgelaufene ohne Frage, und das Journal nennt den Wechsel', async () => {
  const { stock, turnOn, lines } = await profile()
  const expired = await foreign(Date.now() - DAY)
  await mkdir(folder)
  await writeFile(local, expired.pem)
  // Mit diesem lief Remote Control, solange es galt.
  stock.known.stored = expired.fingerprint
  await pairOne(stock.devices)
  const renewed = await turnOn()
  expect(renewed).toBe(await fingerprintIn(local))
  expect(renewed).not.toBe(expired.fingerprint)
  expect(stock.known.stored).toBe(renewed)
  expect(lines()).toMatchObject([{ kind: 'certificate-renewed', fingerprint: renewed }])
})

it('ein abgelaufenes fremdes zählt nicht als eigenes: Auch das neu erzeugte fragt, und die Bestätigung trifft es', async () => {
  const { shares, turnOn, stock } = await profile()
  const known = await turnOn()
  await shares.change(off)
  await writeFile(local, (await foreign(Date.now() - DAY)).pem)
  const asked = await turnOn()
  const fingerprint = await fingerprintIn(local)
  expect(asked).toEqual({ reason: 'certificate-changed', certificate: { fingerprint, custom: false, known } })
  expect(await turnOn({ ...on, certificate: fingerprint })).toBe(fingerprint)
  expect(stock.known.stored).toBe(fingerprint)
})

it('fragt auch, wenn das bekannte Zertifikat fehlt', async () => {
  const { shares, turnOn } = await profile()
  const known = await turnOn()
  await shares.change(off)
  await rm(folder, { recursive: true })
  expect(await turnOn()).toMatchObject({ reason: 'certificate-changed', certificate: { known } })
})

it.each([
  ['kein Fingerabdruck und kein Gerät', { phone: false, broken: false }, true],
  ['kein Fingerabdruck und ein Gerät', { phone: true, broken: false }, false],
  ['ein unlesbarer Fingerabdruck und ein Gerät', { phone: true, broken: true }, false],
  ['ein unlesbarer Fingerabdruck und kein Gerät', { phone: false, broken: true }, false]
])('%s: Start nur im ersten Fall ohne Bestätigung', async (_name, { phone, broken }, starts) => {
  const { stock, turnOn } = await profile()
  if (phone) await pairOne(stock.devices)
  stock.known.broken = broken
  const reply = await turnOn()
  const fingerprint = await fingerprintIn(local)
  if (starts) return expect(reply).toBe(fingerprint)
  expect(reply).toMatchObject({ reason: 'certificate-changed', certificate: { fingerprint, custom: false } })
  expect(await turnOn({ ...on, certificate: fingerprint })).toBe(fingerprint)
})

it('zwei Profile, ein Ordner: Erneuert das eine, fragt das andere nach und übernimmt nichts still', async () => {
  const [one, other] = [await profile(), await profile()]
  const shared = await foreign(Date.now() - DAY)
  await mkdir(folder)
  await writeFile(local, shared.pem)
  for (const { stock } of [one, other]) stock.known.stored = shared.fingerprint
  const renewed = await one.turnOn()
  await one.shares.change(off)
  expect(await other.turnOn()).toEqual({
    reason: 'certificate-changed',
    certificate: { fingerprint: renewed, custom: false, known: shared.fingerprint }
  })
  expect(other.stock.known.stored).toBe(shared.fingerprint)
  expect(await other.turnOn({ ...on, certificate: renewed as string })).toBe(renewed)
  expect(other.lines()).toMatchObject([{ kind: 'certificate-confirmed' }])
  expect(one.lines()).toMatchObject([{ kind: 'certificate-renewed' }])
})

it('lässt sich nichts festhalten, startet der Server nicht und legt kein neues Zertifikat ab', async () => {
  const { stock, turnOn } = await profile()
  stock.breakDisk()
  expect(await turnOn()).toEqual({ reason: 'certificate-not-saved' })
  expect(stock.log.error).toHaveBeenCalledWith('agent-api.remote-certificate', 'write-failed (ENOSPC)')
  await expect(readFile(local)).rejects.toThrow()
  stock.breakDisk(false)
  expect(await turnOn()).toBe(await fingerprintIn(local))
})

/** Lässt das Ablegen von `local.pem` einmal scheitern, samt allen Anläufen von `renameWithRetry`. */
function lockOnce() {
  for (let attempt = 0; attempt < 5; attempt++)
    vi.mocked(rename).mockImplementationOnce(async (_from, to) => {
      expect(to).toBe(local)
      throw Object.assign(new Error(`EPERM: rename '${local}'`), { code: 'EPERM' })
    })
}

it.each(['Erneuerung', 'erster Start'])(
  '%s: Lässt sich local.pem nicht ablegen, startet das nächste Einschalten ohne Frage',
  async (kind) => {
    const { stock, turnOn, lines } = await profile()
    const expired = await foreign(Date.now() - DAY)
    const before = kind === 'Erneuerung' ? expired.fingerprint : undefined
    if (before) {
      await mkdir(folder)
      await writeFile(local, expired.pem)
      stock.known.stored = before
    }
    lockOnce()
    expect(await turnOn()).toEqual({ reason: 'certificate' })
    // Der Fehlercode des Systems, ohne den Pfad aus seiner Meldung.
    expect(stock.log.error.mock.calls).toEqual([['agent-api.remote-certificate', 'keep-failed (EPERM)']])
    expect([stock.known.stored, lines()]).toEqual([before, []])
    const started = await turnOn()
    expect(started).toBe(await fingerprintIn(local))
    expect(stock.known.stored).toBe(started)
    expect(lines()).toMatchObject(before ? [{ kind: 'certificate-renewed', fingerprint: started }] : [])
  }
)

it('aus und gleich wieder ein: Bekannt ist das Zertifikat, das im Ordner liegt und mit dem der Server läuft', async () => {
  const { shares, stock, turnOn } = await profile()
  // Das Ablegen des ersten Starts dauert, bis der zweite seines abgelegt hätte.
  const isHeld = vi.fn()
  vi.mocked(rename).mockImplementationOnce(async (from, to) => {
    isHeld()
    await new Promise((resolve) => setTimeout(resolve, 700))
    await copyFile(String(from), String(to))
    await rm(String(from))
  })
  const first = turnOn()
  await vi.waitFor(() => expect(isHeld).toHaveBeenCalled(), 5000)
  await shares.change(off)
  const second = await turnOn()
  await first
  expect(second).toBe(await fingerprintIn(local))
  expect(stock.known.stored).toBe(second)
})
