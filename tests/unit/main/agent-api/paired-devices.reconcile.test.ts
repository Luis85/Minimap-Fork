// Der Abgleich des Gerätebestands mit dem Journal der Erteilungen (agenten-zugriff/59, E169, E207, E208), beim Start und
// bei jedem Einschalten: Was jemand von Hand in den Bestand schreibt, gilt nicht und ist zu sehen.
import { mkdtemp, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, onTestFinished } from 'vitest'
import { fileGrantJournal } from '@src/main/adapters/grant-journal'
import { sha256OfText } from '@src/main/adapters/node-hash'
import type { StoredDevice } from '@src/main/ports/devices'
import { DEVICE_LIFETIME_MS } from '@src/shared/agent-api/devices'
import { deviceStock, pairOne } from '@tests/support/device-stock'

const DAY = 86_400_000

/** Ein Gerät, gekoppelt in einem früheren Lauf, und was danach von Hand in der Datei steht. */
async function pairedBefore(now = () => 1_000) {
  const first = deviceStock({ now })
  await first.devices.start()
  const token = await pairOne(first.devices)
  const [device] = first.file.stored as [StoredDevice]
  /** Der nächste Start über denselben Dateien. */
  async function restart(edit: Partial<StoredDevice> | readonly StoredDevice[] = {}) {
    const { file, entries } = first
    file.stored = Array.isArray(edit) ? [...edit] : file.stored.map((one) => ({ ...one, ...edit }))
    const next = deviceStock({ file, entries, now })
    await next.devices.start()
    return next
  }
  return { ...first, token, device, restart }
}

describe('Ein Eintrag im Bestand', () => {
  it('gilt nach einem Neustart weiter, mit seinen Rechten', async () => {
    const { devices, device, token, restart } = await pairedBefore()
    await devices.setRights(device.id, { control: true })
    const next = await restart()
    expect(next.devices.recognize(token)).toEqual({ id: device.id, control: true, start: false })
    expect(next.devices.notices()).toEqual([])
  })

  it('ohne Zeile seiner Kopplung gilt nicht und wird genannt', async () => {
    const { device, token, restart } = await pairedBefore()
    const foreign = { ...device, id: crypto.randomUUID(), hash: sha256OfText('fremd'), control: true }
    const next = await restart([device, foreign])
    expect(next.devices.recognize('fremd')).toBeUndefined()
    expect(next.devices.recognize(token)).toBeDefined()
    expect(next.devices.notices()).toEqual([{ kind: 'unpaired', device: foreign.id }])
    expect(next.log.warn).toHaveBeenCalledWith('agent-api.devices', { notices: ['unpaired'] })
  })

  it('mit anderem Hash gilt nicht', async () => {
    const { device, token, restart } = await pairedBefore()
    const next = await restart({ hash: sha256OfText('fremd') })
    expect([next.devices.recognize('fremd'), next.devices.recognize(token)]).toEqual([undefined, undefined])
    expect(next.devices.notices()).toEqual([{ kind: 'unpaired', device: device.id }])
  })

  it('mit einem Recht ohne Erteilung behält das Gerät, das Recht gilt als aus', async () => {
    const { device, token, restart } = await pairedBefore()
    const next = await restart({ control: true, start: true })
    expect(next.devices.recognize(token)).toEqual({ id: device.id, control: false, start: false })
    expect(next.devices.notices()).toEqual([{ kind: 'right', device: device.id }])
  })

  it('eines widerrufenen Geräts gilt nicht, und sein altes Token ergibt keinen Aufrufer', async () => {
    const { devices, device, token, restart } = await pairedBefore()
    await devices.setRights(device.id, { control: true })
    await devices.revoke(device.id)
    const next = await restart([{ ...device, control: true }])
    expect(next.devices.recognize(token)).toBeUndefined()
    expect(next.devices.list()).toEqual([])
    expect(next.devices.notices()).toEqual([{ kind: 'removed', device: device.id }])
    // Auch „Alle Geräte entfernen“ trifft eines, das nur noch das Journal kennt.
    expect(await next.devices.revokeAll()).toEqual({ ok: true })
    expect(next.devices.notices()).toEqual([])
  })

  it('mit einem entzogenen Recht, von Hand wieder gesetzt: Es gilt als aus', async () => {
    const { devices, device, token, restart } = await pairedBefore()
    await devices.setRights(device.id, { control: true, start: true })
    await devices.setRights(device.id, { control: false })
    const next = await restart({ control: true, start: true })
    expect(next.devices.recognize(token)).toEqual({ id: device.id, control: false, start: true })
    expect(next.devices.notices()).toEqual([{ kind: 'right', device: device.id }])
  })

  it('gilt nicht über den Ablauf der Kopplung hinaus: Ein verlängerter wird auf 90 Tage gekürzt', async () => {
    let now = 1_000
    const { token, restart } = await pairedBefore(() => now)
    now += 80 * DAY
    // Auch die Zeit der Kopplung in der Datei zählt nicht, nur die im Journal.
    const next = await restart({ until: now + 90 * DAY, pairedAt: now })
    expect(next.devices.list()).toMatchObject([{ until: 1_000 + DEVICE_LIFETIME_MS }])
    now = 1_000 + DEVICE_LIFETIME_MS
    expect(next.devices.recognize(token)).toBeUndefined()
  })

  it('behält einen früheren Ablauf', async () => {
    const { restart } = await pairedBefore()
    expect((await restart({ until: 5_000 })).devices.list()).toMatchObject([{ until: 5_000 }])
  })
})

describe('Wann und womit', () => {
  it('gleicht bei jedem Einschalten ab, nicht nur beim Start', async () => {
    const { devices, device, file, token } = await pairedBefore()
    file.stored = [device, { ...device, id: crypto.randomUUID(), hash: sha256OfText('fremd') }]
    await devices.check()
    expect(devices.recognize('fremd')).toBeUndefined()
    expect(devices.recognize(token)).toBeDefined()
    expect(devices.notices()).toMatchObject([{ kind: 'unpaired' }])
  })

  it('liest auch die gedrehten Dateien des Journals', async () => {
    const folder = await mkdtemp(join(tmpdir(), 'minimap-devices-'))
    onTestFinished(() => rm(folder, { recursive: true, force: true }))
    // Jede Zeile beginnt eine neue Datei.
    const entries = Object.assign(fileGrantJournal(folder, 1), { failWrites: false }) as never
    const first = deviceStock({ entries })
    await first.devices.start()
    const token = await pairOne(first.devices)
    const gone = await pairOne(first.devices)
    const [kept, removed] = first.file.stored as [StoredDevice, StoredDevice]
    await first.devices.setRights(kept.id, { start: true })
    await first.devices.revoke(removed.id)
    expect((await readdir(folder)).length).toBeGreaterThan(3)
    first.file.stored = [...first.file.stored, removed]
    const next = deviceStock({ file: first.file, entries })
    await next.devices.start()
    expect(next.devices.recognize(token)).toMatchObject({ start: true })
    expect(next.devices.recognize(gone)).toBeUndefined()
  })

  it('mit kaputtem Bestand gilt kein Gerät, und das Fenster erfährt es', async () => {
    const { file, token, restart } = await pairedBefore()
    file.broken = true
    const next = await restart()
    expect([next.devices.recognize(token), next.devices.any()]).toEqual([undefined, false])
    expect(next.devices.notices()).toEqual([{ kind: 'unreadable' }])
    // Neu koppeln räumt es auf.
    expect(next.devices.recognize(await pairOne(next.devices))).toBeDefined()
    expect(next.devices.notices()).toEqual([])
  })

  it('ohne lesbares Journal gilt kein Gerät, keines kommt dazu, und der Bestand bleibt stehen', async () => {
    const { entries, file, token, restart } = await pairedBefore()
    entries.unreadable = true
    const next = await restart()
    expect(next.devices.recognize(token)).toBeUndefined()
    expect(next.devices.notices()).toEqual([{ kind: 'journal-unreadable' }])
    expect(await next.devices.pair('Neu')).toEqual({ reason: 'not-saved' })
    expect(file.stored).toHaveLength(1)
    entries.unreadable = false
    // Vor der nächsten Kopplung liest es neu, statt den Bestand zu ersetzen.
    await pairOne(next.devices)
    expect(next.devices.recognize(token)).toBeDefined()
    expect(file.stored).toHaveLength(2)
  })

  it('nach einer neueren Fassung im Journal zählt nur, was dahinter steht', async () => {
    const { entries, token, restart } = await pairedBefore()
    entries.newerAfter = entries.entries.length
    const next = await restart()
    expect(next.devices.recognize(token)).toBeUndefined()
    expect(next.devices.recognize(await pairOne(next.devices))).toBeDefined()
  })
})

describe('Umzug aus dem Ordner des Kontos (E187)', () => {
  it.each([
    ['gerade umgezogen', 'now'],
    ['in einem früheren Lauf umgezogen', 'earlier'],
    ['nicht zu sichern', { reason: 'failed', code: 'EACCES' }]
  ] as const)('%s: sagt, dass jedes Gerät einmal neu koppelt, bis eines gekoppelt ist', async (_name, old) => {
    const { devices, file } = deviceStock()
    file.old = old
    await devices.start()
    expect(devices.any()).toBe(false)
    expect(devices.notices()).toEqual([{ kind: 'old-devices' }])
    await devices.check()
    expect(devices.notices()).toEqual([{ kind: 'old-devices' }])
    await pairOne(devices)
    expect(devices.notices()).toEqual([])
  })

  it('sagt es nach einem Neustart nicht mehr, sobald je ein Gerät gekoppelt war', async () => {
    const { file, restart } = await pairedBefore()
    file.old = 'earlier'
    expect((await restart()).devices.notices()).toEqual([])
  })
})
