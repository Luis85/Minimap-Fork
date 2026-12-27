// Mit welchem Zertifikat Remote Control startet (agenten-zugriff/63), am Kern ohne Server: bekannt, zum ersten Mal, selbst
// erneuert oder erst nach der Bestätigung. Den Weg mit echten Dateien prüft ../remote-control/certificate.test.ts.
import { describe, expect, it } from 'vitest'
import { memoryCertificateFile } from '@tests/fakes/certificate-file'
import { fingerprintOf } from '@tests/devices/certificate-conformance'
import { storedDevice } from '@tests/devices/conformance'
import { memoryDeviceFile } from '@tests/fakes/devices'
import { deviceStock, pairOne } from '@tests/support/device-stock'

const [OLD, NEW, OTHER] = [fingerprintOf('AA'), fingerprintOf('BB'), fingerprintOf('CC')]
const changed = { reason: 'certificate-changed' }
const notSaved = { reason: 'certificate-not-saved' }
const own = (fingerprint: string, replaces?: string) => ({ fingerprint, custom: false, ...(replaces && { replaces }) })

/** Ein Profil, das `known` kennt; mit `phones` gekoppelten Geräten. */
async function profile(known?: string, phones = 0) {
  const stock = deviceStock({ known: memoryCertificateFile(known) })
  await stock.devices.start()
  for (let i = 0; i < phones; i++) await pairOne(stock.devices)
  await stock.devices.check()
  const lines = () => stock.entries.entries.filter(({ kind }) => kind.startsWith('certificate-'))
  return { ...stock, lines }
}

describe('ohne gemerkten Fingerabdruck', () => {
  it('und ohne Gerät ist es ein erster Start: Er gilt und steht danach im Profil', async () => {
    const { certificate, known, lines } = await profile()
    expect(await certificate.check(own(NEW))).toEqual({ ok: true })
    expect(known.stored).toBe(NEW)
    expect([certificate.waiting(), lines()]).toEqual([undefined, []])
  })

  it('aber mit einem Gerät startet nichts, auch nicht mit einem eben erneuerten', async () => {
    const { certificate, known } = await profile(undefined, 1)
    expect(await certificate.check(own(NEW, OLD))).toEqual(changed)
    expect(known.stored).toBeUndefined()
    expect(certificate.waiting()).toEqual({ fingerprint: NEW, custom: false })
  })

  it.each([
    ['nennt der Bestand nur ein Gerät, das nicht gilt', { stored: [storedDevice()] }],
    ['ist der Bestand kaputt', { broken: true }],
    ['ist der Bestand nicht zu lesen', { unreadable: true }]
  ])('und %s, startet auch nichts (A28)', async (_name, state) => {
    const { certificate, devices } = deviceStock({ file: Object.assign(memoryDeviceFile(), state) })
    await devices.check()
    expect(await certificate.check(own(NEW))).toEqual(changed)
  })
})

it.each(['broken', 'unreadable'] as const)(
  'ein Fingerabdruck, der %s ist, gilt nie als erster Start',
  async (state) => {
    const { certificate, known } = await profile(OLD)
    known[state] = true
    expect(await certificate.check(own(OLD))).toEqual(changed)
    expect(certificate.waiting()).toEqual({ fingerprint: OLD, custom: false })
  }
)

it('das bekannte Zertifikat startet ohne Frage und ohne Zeile, und nichts wartet mehr', async () => {
  const { certificate, lines } = await profile(OLD, 1)
  expect(await certificate.check(own(NEW))).toEqual(changed)
  expect(await certificate.check(own(OLD))).toEqual({ ok: true })
  expect([certificate.waiting(), lines()]).toEqual([undefined, []])
})

describe('selbst erneuert', () => {
  it('ersetzt das bekannte ohne Bestätigung, und das Journal nennt den Wechsel', async () => {
    const { certificate, known, lines } = await profile(OLD, 1)
    expect(await certificate.check(own(NEW, OLD))).toEqual({ ok: true })
    expect(known.stored).toBe(NEW)
    expect(lines()).toMatchObject([{ kind: 'certificate-renewed', fingerprint: NEW }])
  })

  it('zählt nicht, wenn vorher schon ein fremdes an der Stelle des bekannten lag', async () => {
    const { certificate, known } = await profile(OLD)
    expect(await certificate.check(own(NEW, OTHER))).toEqual(changed)
    expect(known.stored).toBe(OLD)
  })

  it.each(['Journal', 'Datei'])('startet nicht, wenn sich %s nicht schreiben lässt', async (where) => {
    const { certificate, entries, known } = await profile(OLD)
    ;(where === 'Journal' ? entries : known).failWrites = true
    expect(await certificate.check(own(NEW, OLD))).toEqual(notSaved)
    expect(known.stored).toBe(OLD)
  })
})

describe('ein eben erzeugtes Zertifikat wird erst bekannt, wenn es abgelegt ist', () => {
  const kept = { keep: async () => ({ ok: true }) as const }
  const failed = { keep: async () => ({ reason: 'write-failed', code: 'EBUSY' }) as const }
  const certificateFailed = { reason: 'certificate' }

  it.each([
    ['Erneuerung', OLD, [{ kind: 'certificate-renewed', fingerprint: OTHER }]],
    ['erster Start', undefined, []]
  ])(
    '%s: Scheitert das Ablegen, bleibt das bisherige, und der nächste Versuch fragt nicht',
    async (_name, before, rows) => {
      const { certificate, known, lines } = await profile(before)
      expect(await certificate.check({ ...own(NEW, before), ...failed })).toEqual(certificateFailed)
      expect([known.stored, lines()]).toEqual([before, []])
      expect(await certificate.check({ ...own(OTHER, before), ...kept })).toEqual({ ok: true })
      expect([known.stored, known.pending]).toEqual([OTHER, undefined])
      expect(lines()).toMatchObject(rows)
    }
  )

  it('endet der Prozess nach dem Ablegen, übernimmt der nächste Start das eigene, auch wenn es wieder ersetzt ist', async () => {
    for (const presented of [own(NEW), { ...own(OTHER, NEW), ...kept }]) {
      const { certificate, known, lines } = await profile(OLD, 1)
      known.pending = NEW
      expect(await certificate.check(presented)).toEqual({ ok: true })
      expect(known.stored).toBe(presented.fingerprint)
      expect(lines()).toMatchObject([{ kind: 'certificate-renewed', fingerprint: presented.fingerprint }])
    }
  })

  it('scheitert das Ablegen über einem angekündigten, das im Ordner liegt, gilt dieses weiter', async () => {
    const { certificate, known } = await profile(OLD, 1)
    known.pending = NEW
    expect(await certificate.check({ ...own(OTHER, NEW), ...failed })).toEqual(certificateFailed)
    expect(await certificate.check({ ...own(fingerprintOf('DD'), NEW), ...kept })).toEqual({ ok: true })
  })

  it('ein angekündigtes macht weder ein fremdes bekannt noch neben Geräten einen ersten Start', async () => {
    const renewing = await profile(OLD)
    renewing.known.pending = NEW
    expect(await renewing.certificate.check(own(OTHER))).toEqual(changed)
    const first = await profile(undefined, 1)
    first.known.pending = NEW
    expect(await first.certificate.check(own(NEW))).toEqual(changed)
  })

  it('auf eine Bestätigung wartet nur, was abgelegt ist', async () => {
    const { certificate, known } = await profile(OLD)
    expect(await certificate.check({ ...own(NEW), ...failed })).toEqual(certificateFailed)
    expect(certificate.waiting()).toBeUndefined()
    expect(await certificate.accept(NEW)).toEqual({ reason: 'not-found' })
    expect(known.stored).toBe(OLD)
    expect(await certificate.check({ ...own(OTHER), ...kept })).toEqual(changed)
    expect(certificate.waiting()).toMatchObject({ fingerprint: OTHER, known: OLD })
  })
})

describe('Bestätigung', () => {
  it('steht im Journal, gilt für genau dieses Zertifikat und nur, solange es wartet', async () => {
    const { certificate, known, lines } = await profile(OLD, 1)
    expect(await certificate.accept(NEW)).toEqual({ reason: 'not-found' })
    expect(await certificate.check({ fingerprint: NEW, custom: true })).toEqual(changed)
    expect(certificate.waiting()).toEqual({ fingerprint: NEW, custom: true, known: OLD })
    // Inzwischen liegt ein drittes da: Das zweite hat der Nutzer gesehen, aber es ist fort.
    expect(await certificate.check(own(OTHER))).toEqual(changed)
    expect(await certificate.accept(NEW)).toEqual({ reason: 'not-found' })
    expect([known.stored, lines()]).toEqual([OLD, []])
    expect(await certificate.accept(OTHER)).toEqual({ ok: true })
    expect(lines()).toMatchObject([{ kind: 'certificate-confirmed', fingerprint: OTHER }])
    expect(await certificate.check(own(OTHER))).toEqual({ ok: true })
  })

  it('lässt eine Frage stehen, die erst während des Schreibens dazukam', async () => {
    const { certificate, known } = await profile(OLD, 1)
    await certificate.check(own(NEW))
    const write = known.write.bind(known)
    known.write = async (...content) => {
      known.write = write
      const written = await write(...content)
      expect(await certificate.check(own(OTHER))).toEqual(changed)
      return written
    }
    expect(await certificate.accept(NEW)).toEqual({ ok: true })
    expect(certificate.waiting()).toMatchObject({ fingerprint: OTHER })
  })

  it('gilt nicht, wenn sie sich nicht festhalten lässt, und lässt sich wiederholen', async () => {
    const { certificate, entries, known } = await profile(OLD)
    await certificate.check(own(NEW))
    entries.failWrites = true
    expect(await certificate.accept(NEW)).toEqual({ reason: 'not-recorded' })
    entries.failWrites = false
    known.failWrites = true
    expect(await certificate.accept(NEW)).toEqual({ reason: 'not-saved' })
    expect(await certificate.check(own(NEW))).toEqual(changed)
    known.failWrites = false
    expect(await certificate.accept(NEW)).toEqual({ ok: true })
  })
})
