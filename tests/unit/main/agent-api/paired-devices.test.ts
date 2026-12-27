// Das Register der gekoppelten Geräte (agenten-zugriff/59): was Kopplung, Recht, Entzug und Widerruf bewirken, auch wenn
// sich nichts schreiben lässt oder mehreres zugleich geschieht. Den Abgleich mit dem Journal prüft `paired-devices.reconcile.test.ts`.
import { describe, expect, it, vi } from 'vitest'
import { sha256OfText } from '@src/main/adapters/node-hash'
import { DEVICE_LIFETIME_MS } from '@src/shared/agent-api/devices'
import { deviceStock, pairOne } from '@tests/support/device-stock'

const ok = { ok: true }

/** Zwei gekoppelte Geräte: `lost` verliert im Test etwas, `kept` nicht. */
async function pair() {
  const stock = deviceStock()
  await stock.devices.start()
  const lost = await pairOne(stock.devices)
  const kept = await pairOne(stock.devices, 'Pixel')
  const [first, second] = stock.devices.list()
  const kinds = () => stock.entries.entries.map(({ kind }) => kind)
  return { ...stock, lost, kept, id: first!.id, other: second!.id, kinds }
}

it('meldet den Ablauf jeder Kopplung, wenn er eintritt, und danach nichts mehr', async () => {
  vi.useFakeTimers()
  try {
    const { devices } = deviceStock()
    await devices.start()
    const first = await pairOne(devices)
    await vi.advanceTimersByTimeAsync(90 * 60_000)
    const second = await pairOne(devices, 'Pixel')
    const changed = vi.fn(() => [first, second].map((token) => !!devices.recognize(token)))
    devices.onChange(changed)
    await vi.advanceTimersByTimeAsync(DEVICE_LIFETIME_MS - 90 * 60_000 - 1)
    expect(changed).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(changed.mock.results.map(({ value }) => value)).toEqual([[false, true]])
    await vi.advanceTimersByTimeAsync(90 * 60_000)
    expect(changed.mock.results.at(-1)!.value).toEqual([false, false])
    expect(changed).toHaveBeenCalledTimes(2)
    expect(vi.getTimerCount()).toBe(0)
  } finally {
    vi.useRealTimers()
  }
})

describe('Bestand und Journal', () => {
  it('hält je Gerät Kennung, Hash, Zeit der Kopplung, Ablauf und beide Rechte, nie das Token', async () => {
    const stock = deviceStock({ now: () => 1_000 })
    await stock.devices.start()
    const token = await pairOne(stock.devices)
    const until = 1_000 + DEVICE_LIFETIME_MS
    const id = stock.devices.list()[0]!.id
    const hash = sha256OfText(token)
    expect(stock.file.stored).toEqual([
      { id, name: 'iPhone', hash, pairedAt: 1_000, until, control: false, start: false }
    ])
    expect(stock.devices.list()).toEqual([{ id, name: 'iPhone', until, control: false, start: false }])
  })

  it('schreibt je Kopplung, Recht, Entzug und Widerruf eine Zeile mit Kennung und Hash, nie mit dem Token', async () => {
    const { devices, entries, file, log, lost, kept, id, other } = await pair()
    entries.entries = []
    await devices.setRights(id, { control: true, start: true })
    await devices.setRights(id, { control: false })
    await devices.revoke(id)
    await devices.revokeAll()
    const one = { device: id, hash: sha256OfText(lost) }
    const lines = entries.entries.map(({ seq: _seq, at: _at, ...fact }) => fact)
    expect(lines).toEqual([
      { kind: 'device-right-granted', ...one, right: 'control' },
      { kind: 'device-right-granted', ...one, right: 'start' },
      { kind: 'device-right-withdrawn', ...one, right: 'control' },
      { kind: 'device-removed', ...one },
      { kind: 'device-removed', device: other, hash: sha256OfText(kept) }
    ])
    const written = JSON.stringify([entries.entries, file.stored, log, devices.list()])
    for (const token of [lost, kept]) expect(written).not.toContain(token)
  })

  it('gibt ohne Zeile im Journal weder Kopplung noch Recht', async () => {
    const { devices, entries, file, id, lost } = await pair()
    entries.failWrites = true
    expect(await devices.pair('Neu')).toEqual({ reason: 'not-saved' })
    expect(await devices.setRights(id, { control: true })).toEqual({ reason: 'not-recorded' })
    expect(devices.recognize(lost)).toEqual({ id, control: false, start: false })
    expect(file.stored.map(({ control }) => control)).toEqual([false, false])
  })

  it('nimmt die Zeile zurück, wenn sich die Datei nicht schreiben lässt', async () => {
    const { devices, file, id, lost, kinds } = await pair()
    file.failWrites = true
    expect(await devices.setRights(id, { start: true })).toEqual({ reason: 'not-saved' })
    expect(await devices.pair('Neu')).toEqual({ reason: 'not-saved' })
    expect(devices.recognize(lost)?.start).toBe(false)
    expect(devices.list()).toHaveLength(2)
    expect(kinds().slice(2)).toEqual([
      ...['device-right-granted', 'device-right-withdrawn'],
      ...['device-paired', 'device-removed']
    ])
  })

  it('verliert nichts, wenn zwei Kopplungen und ein Recht zugleich gespeichert werden', async () => {
    const { devices, file, id, lost } = await pair()
    const [one, two] = await Promise.all([pairOne(devices), pairOne(devices), devices.setRights(id, { start: true })])
    expect([one, two].map((token) => !!devices.recognize(token))).toEqual([true, true])
    expect(devices.recognize(lost)?.start).toBe(true)
    expect(file.stored).toHaveLength(4)
  })

  it('koppelt höchstens 16 Geräte und kennt nur gültige Tokens', async () => {
    let now = 1_000
    const { devices } = deviceStock({ now: () => now })
    await devices.start()
    const tokens: string[] = []
    for (let i = 0; i < 16; i++) tokens.push(await pairOne(devices))
    expect(devices.full()).toBe(true)
    expect(await devices.pair('Neu')).toEqual({ reason: 'full' })
    expect(devices.recognize('a'.repeat(64))).toBeUndefined()
    now += DEVICE_LIFETIME_MS - 1
    expect(devices.recognize(tokens[0]!)).toBeDefined()
    now += 1
    expect([devices.recognize(tokens[0]!), devices.any()]).toEqual([undefined, false])
  })

  it('lässt eine abgelaufene Kopplung beim Zurückstellen der Uhr nicht wieder aufleben', async () => {
    let now = 1_000
    const { devices } = deviceStock({ now: () => now })
    await devices.start()
    const older = await pairOne(devices)
    const { id, until } = devices.list()[0]!
    expect(await devices.setRights(id, { control: true, start: true })).toEqual(ok)
    now += 100
    const newer = await pairOne(devices, 'Pixel')
    now = until - 1
    expect(devices.recognize(older)).toEqual({ id, control: true, start: true })
    now = until
    expect(devices.recognize(older)).toBeUndefined()
    now = until - 1
    expect(devices.recognize(older)).toBeUndefined()
    expect(devices.recognize(newer)).toBeDefined()
    expect(devices.list().map(({ name }) => name)).toEqual(['Pixel'])
    expect(await devices.setRights(id, { start: true })).toEqual({ reason: 'not-found' })
  })

  it('entfernt jede Kopplung genau einmal, wenn beim Aufwachen ein anderes Gerät widerrufen wird', async () => {
    let now = 1_000
    const { devices, entries } = deviceStock({ now: () => now })
    await devices.start()
    await pairOne(devices)
    now += 1
    await pairOne(devices, 'Pixel')
    const [older, newer] = devices.list()
    now = older!.until
    expect(await devices.revoke(newer!.id)).toEqual(ok)
    expect(entries.entries.filter(({ kind }) => kind === 'device-removed')).toHaveLength(2)
    expect(devices.any()).toBe(false)
  })

  it('bewahrt den Ablauf nach Neustart auch bei einer alten Gerätedatei', async () => {
    let now = 1_000
    const { devices, entries, file } = deviceStock({ now: () => now })
    await devices.start()
    const token = await pairOne(devices)
    file.failWrites = true
    now += DEVICE_LIFETIME_MS
    expect(devices.any()).toBe(false)
    now = 1_000
    await devices.check()
    expect(devices.recognize(token)).toBeUndefined()
    const next = deviceStock({ now: () => now, entries, file })
    await next.devices.start()
    expect(next.devices.recognize(token)).toBeUndefined()
    expect(entries.entries.filter(({ kind }) => kind === 'device-removed')).toHaveLength(1)
  })

  it('nennt ein unbekanntes Gerät, statt etwas zu ändern', async () => {
    const { devices, entries } = await pair()
    const before = entries.entries.length
    const unknown = crypto.randomUUID()
    expect(await devices.revoke(unknown)).toEqual({ reason: 'not-found' })
    expect(await devices.setRights(unknown, { control: true })).toEqual({ reason: 'not-found' })
    expect(entries.entries).toHaveLength(before)
  })
})

describe('Widerruf und Entzug', () => {
  it('gelten mit dem Aufruf, vor dem Schreiben, und melden sich sofort', async () => {
    const { devices, file, id, lost, kept } = await pair()
    let release!: () => void
    file.held = new Promise((resolve) => (release = resolve))
    const changed = vi.fn(() => devices.recognize(lost))
    const forget = devices.onChange(changed)
    const removal = devices.revoke(id)
    expect(devices.recognize(lost)).toBeUndefined()
    expect(changed).toHaveLastReturnedWith(undefined)
    expect(devices.recognize(kept)).toBeDefined()
    forget()
    release()
    expect(await removal).toEqual(ok)
    expect(file.stored).toHaveLength(1)
    expect(changed).toHaveBeenCalledOnce()
  })

  it('gelten auch ganz ohne Platte und heißen erst dann ungespeichert, bis eines von beidem steht', async () => {
    const { devices, breakDisk, entries, file, id, other, lost } = await pair()
    await devices.setRights(other, { control: true })
    breakDisk()
    expect(await devices.setRights(other, { control: false })).toEqual({ reason: 'write-failed' })
    expect(devices.unsaved()).toBe('right-unsaved')
    expect(await devices.revoke(id)).toEqual({ reason: 'write-failed' })
    expect(await devices.setRights(other, { start: false })).toEqual({ reason: 'write-failed' })
    // Ein weiterer Rechteentzug macht aus dem entfernten Gerät keinen geringeren Hinweis.
    expect(devices.unsaved()).toBe('removal-unsaved')
    expect(devices.recognize(lost)).toBeUndefined()

    await devices.save()
    expect(devices.unsaved()).toBe('removal-unsaved')
    entries.failWrites = false
    await devices.save()
    expect(devices.unsaved()).toBeUndefined()
    // Die Datei hinkt noch nach, das Journal entscheidet beim nächsten Start.
    expect(file.stored).toHaveLength(2)
    const again = deviceStock({ file, entries })
    await again.devices.start()
    expect(again.devices.list()).toMatchObject([{ id: other, control: false }])
  })

  it('genügt mit der Datei allein: Ohne Journal kommt das Gerät nach einem Neustart nicht wieder', async () => {
    const { devices, entries, file, id, other } = await pair()
    entries.failWrites = true
    expect(await devices.revoke(id)).toEqual(ok)
    entries.failWrites = false
    const again = deviceStock({ file, entries })
    await again.devices.start()
    expect(again.devices.list()).toMatchObject([{ id: other }])
  })

  it('übersteht im selben Lauf das neue Einschalten, ohne als fremder Eintrag zu gelten', async () => {
    const { devices, breakDisk, file, id, lost } = await pair()
    breakDisk()
    await devices.revoke(id)
    await devices.check()
    expect(devices.recognize(lost)).toBeUndefined()
    expect(devices.notices()).toEqual([])
    breakDisk(false)
    await devices.check()
    expect(file.stored).toHaveLength(1)
    expect(devices.unsaved()).toBeUndefined()
  })

  it('gewinnt gegen eine Erteilung, die gerade geschrieben wird, auch im Journal', async () => {
    const { devices, entries, file, id, lost } = await pair()
    let release!: () => void
    file.held = new Promise((resolve) => (release = resolve))
    const granting = devices.setRights(id, { control: true })
    await vi.waitFor(() => expect(entries.entries.at(-1)?.kind).toBe('device-right-granted'))
    const seen: (boolean | undefined)[] = []
    devices.onChange(() => seen.push(devices.recognize(lost)?.control))
    const taking = devices.setRights(id, { control: false })
    release()
    await Promise.all([granting, taking])
    expect(seen).not.toContain(true)
    expect(entries.entries.at(-1)?.kind).toBe('device-right-withdrawn')
    expect(file.stored.every(({ control }) => !control)).toBe(true)
  })

  it('gewinnt gegen eine Erteilung, die noch gar nicht an der Reihe war', async () => {
    const { devices, entries, id, other, lost } = await pair()
    await Promise.all([
      devices.setRights(other, { start: true }),
      devices.setRights(id, { control: true }),
      devices.setRights(id, { control: false })
    ])
    expect(devices.recognize(lost)?.control).toBe(false)
    expect(entries.entries.filter((entry) => 'right' in entry && entry.device === id).at(-1)?.kind).toBe(
      'device-right-withdrawn'
    )
  })

  it('entfernt mit allen Geräten auch eines, das gerade gekoppelt wird', async () => {
    const { devices, entries, file } = await pair()
    let release!: () => void
    file.held = new Promise((resolve) => (release = resolve))
    const pairing = devices.pair('Neu')
    await vi.waitFor(() => expect(entries.entries.at(-1)?.kind).toBe('device-paired'))
    const removal = devices.revokeAll()
    release()
    expect(await pairing).toEqual({ reason: 'not-saved' })
    expect(await removal).toEqual(ok)
    expect([devices.list(), file.stored]).toEqual([[], []])
    const again = deviceStock({ file, entries })
    await again.devices.start()
    expect(again.devices.any()).toBe(false)
  })

  it('kommt während des Abgleichs: Das gerade Gelesene bringt das Gerät nicht zurück', async () => {
    const { devices, file, id, lost } = await pair()
    const read = file.read.bind(file)
    let removal: Promise<unknown> | undefined
    file.read = async () => {
      const stored = await read()
      removal = devices.revoke(id)
      return stored
    }
    await devices.check()
    await removal
    expect(devices.recognize(lost)).toBeUndefined()
    expect(file.stored).toHaveLength(1)
  })
})
