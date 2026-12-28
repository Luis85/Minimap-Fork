// Der Gerätebestand, solange er sich nicht lesen lässt (agenten-zugriff/59, A28): Weder eine Kopplung noch ein nachgeholter
// Entzug schreibt über ihn hinweg. Mit den echten Dateien, denn das gedrehte Journal lässt sich anhängen, ohne lesbar zu sein.
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { deviceStock, pairOne } from '@tests/support/device-stock'
import { devicesOnDisk as onDisk } from './devices-on-disk.testutil'

describe('Koppeln', () => {
  it('ersetzt den Bestand nicht, wenn nur eine ältere Datei des Journals nicht lesbar ist', async () => {
    const { start, lost, kept, names, block, folder } = await onDisk()
    const restore = await block(join(folder, 'grants-0001.jsonl'))
    const devices = await start()
    expect(devices.notices()).toEqual([{ kind: 'journal-unreadable' }])
    expect(await devices.pair('Neu')).toEqual({ reason: 'not-saved' })
    expect(devices.any()).toBe(false)
    expect(await names()).toEqual(['iPhone', 'Pixel'])
    await restore()
    const added = await pairOne(devices, 'Neu')
    for (const token of [lost, kept, added]) expect(devices.recognize(token)).toBeDefined()
    expect(await names()).toEqual(['iPhone', 'Pixel', 'Neu'])
  })

  it('ersetzt ihn nicht, wenn er selbst nicht lesbar ist', async () => {
    const { start, kept, names, block, path } = await onDisk()
    const restore = await block(path)
    const devices = await start()
    expect(await devices.pair('Neu')).toEqual({ reason: 'not-saved' })
    await restore()
    await pairOne(devices, 'Neu')
    expect(devices.recognize(kept)).toBeDefined()
    expect(await names()).toEqual(['iPhone', 'Pixel', 'Neu'])
  })

  it('ersetzt ihn auch nicht, wenn der Ordner beim Einschalten fehlte: Ein leeres Journal ist dann keines', async () => {
    const { devices, kept, names, detach } = await onDisk()
    const restore = await detach('nothing')
    await devices.check()
    expect(devices.notices()).toEqual([{ kind: 'journal-unreadable' }])
    await restore()
    await pairOne(devices, 'Neu')
    expect(devices.recognize(kept)).toBeDefined()
    expect(await names()).toEqual(['iPhone', 'Pixel', 'Neu'])
  })
})

describe('Ein ungespeicherter Entzug', () => {
  it.each([
    ['„Erneut versuchen“', 'save'],
    ['neues Einschalten', 'check']
  ] as const)('%s nach einem Abgleich ohne Lesen entfernt nur dieses Gerät', async (_name, retry) => {
    const { devices, start, lost, kept, names, detach } = await onDisk()
    const [first] = devices.list()
    const restore = await detach('file')
    expect(await devices.revoke(first!.id)).toEqual({ reason: 'write-failed' })
    await devices.check()
    expect([devices.any(), devices.unsaved()]).toEqual([false, 'removal-unsaved'])
    // Noch immer ohne Platte: Es bleibt dabei.
    await devices[retry]()
    expect(devices.unsaved()).toBe('removal-unsaved')

    await restore()
    await devices[retry]()
    expect(devices.unsaved()).toBeUndefined()
    expect(devices.notices()).toEqual([])
    expect(await names()).toEqual(['Pixel'])
    for (const one of [devices, await start()]) {
      expect(one.recognize(lost)).toBeUndefined()
      expect(one.recognize(kept)).toBeDefined()
    }
  })

  it('während eines Abgleichs, der das Journal nicht lesen kann, nimmt nur dieses Gerät aus dem Bestand', async () => {
    const { devices, file, entries } = deviceStock()
    await devices.start()
    await pairOne(devices)
    const kept = await pairOne(devices, 'Pixel')
    entries.unreadable = true
    const [first, second] = devices.list()
    const read = file.read.bind(file)
    let removal: Promise<unknown> | undefined
    let granting: Promise<unknown> | undefined
    file.read = async () => {
      file.read = read
      removal = devices.revoke(first!.id)
      // Die Erteilung dahinter findet kein Gerät mehr vor und sagt es.
      granting = devices.setRights(second!.id, { start: true })
      return read()
    }
    await devices.check()
    expect(await removal).toEqual({ ok: true })
    expect(await granting).toEqual({ reason: 'not-saved' })
    expect(file.stored).toMatchObject([{ name: 'Pixel' }])
    entries.unreadable = false
    await devices.check()
    expect(file.stored).toMatchObject([{ name: 'Pixel' }])
    expect(devices.recognize(kept)).toBeDefined()
  })
})

describe('Ein Entzug, den weder Journal noch Bestand annahm', () => {
  it('geht in den Bestand, sobald nur noch das Journal fehlt, auch bei einem Gerät dieses Laufs', async () => {
    const { devices, start, lost, kept, names, detach, block, folder } = await onDisk()
    const [first] = devices.list()
    const attach = await detach('file')
    expect(await devices.revoke(first!.id)).toEqual({ reason: 'write-failed' })
    await devices.check()
    await attach()
    const restore = await block(join(folder, 'grants-0001.jsonl'))
    await devices.save()
    expect(devices.unsaved()).toBeUndefined()
    expect(await names()).toEqual(['Pixel'])
    await restore()
    const next = await start()
    expect(next.recognize(lost)).toBeUndefined()
    expect(next.recognize(kept)).toBeDefined()
  })
})

describe('Entfernen nach einem Rechteentzug ohne Journal', () => {
  it('heißt ungespeichert, wenn der Ordner inzwischen fehlt, und wird danach nachgeholt', async () => {
    const { devices, start, lost, kept, names, detach, block, folder } = await onDisk()
    const [first] = devices.list()
    const restore = await block(join(folder, 'grants-0001.jsonl'))
    await devices.check()
    expect(await devices.setRights(first!.id, { start: false })).toEqual({ ok: true })
    const attach = await detach('nothing')
    expect(await devices.revoke(first!.id)).toEqual({ reason: 'write-failed' })
    expect(devices.unsaved()).toBe('removal-unsaved')
    await attach()
    await devices.save()
    expect(devices.unsaved()).toBeUndefined()
    expect(await names()).toEqual(['Pixel'])
    await restore()
    const next = await start()
    expect(next.recognize(lost)).toBeUndefined()
    expect(next.recognize(kept)).toBeDefined()
  })
})

describe('Alle Geräte entfernen, ohne den Bestand zu kennen', () => {
  it('gilt als ungespeichert, bis Journal oder Datei es wissen, und holt dann jedes nach', async () => {
    const { start, lost, kept, detach } = await onDisk()
    const restore = await detach('file')
    const devices = await start()
    expect(await devices.revokeAll()).toEqual({ reason: 'write-failed' })
    expect(devices.unsaved()).toBe('removal-unsaved')
    await restore()
    await devices.save()
    expect(devices.unsaved()).toBeUndefined()
    const next = await start()
    expect([next.recognize(lost), next.recognize(kept)]).toEqual([undefined, undefined])
  })

  it('trägt es ins Journal nach, wenn nur die Datei unlesbar bleibt', async () => {
    const { start, names, block, detach, path, lost, kept } = await onDisk()
    const restore = await detach('file')
    const devices = await start()
    await devices.revokeAll()
    await restore()
    const heal = await block(path)
    await devices.save()
    expect(devices.unsaved()).toBeUndefined()
    await heal()
    expect(await names()).toHaveLength(2)
    const next = await start()
    expect([next.recognize(lost), next.recognize(kept)]).toEqual([undefined, undefined])
  })

  it.each([
    ['vor', false],
    ['nach', true]
  ])('gewinnt %s dem Lesen gegen einen Abgleich, der das Journal nicht lesen kann', async (_when, isLate) => {
    const { file, entries } = deviceStock()
    const before = deviceStock({ file, entries })
    await before.devices.start()
    const tokens = [await pairOne(before.devices), await pairOne(before.devices, 'Pixel')]
    entries.unreadable = true
    const { devices } = deviceStock({ file, entries })
    const read = file.read.bind(file)
    let removal: Promise<unknown> | undefined
    file.read = async () => {
      file.read = read
      const early = isLate ? await read() : undefined
      removal = devices.revokeAll()
      return early ?? read()
    }
    await devices.start()
    expect(await removal).toEqual({ ok: true })
    expect([file.stored, devices.unsaved()]).toEqual([[], undefined])
    entries.unreadable = false
    await devices.check()
    const next = deviceStock({ file, entries })
    await next.devices.start()
    for (const one of [devices, next.devices])
      expect(tokens.map((token) => one.recognize(token))).toEqual([undefined, undefined])
  })

  it('heißt ungespeichert, wenn sich der Bestand nach dem Abgleich nicht leeren lässt', async () => {
    const { file, entries } = deviceStock()
    const before = deviceStock({ file, entries })
    await before.devices.start()
    const token = await pairOne(before.devices)
    entries.unreadable = true
    const { devices } = deviceStock({ file, entries })
    const read = file.read.bind(file)
    let removal: Promise<unknown> | undefined
    file.read = async () => {
      file.read = read
      file.failWrites = true
      removal = devices.revokeAll()
      return read()
    }
    await devices.start()
    expect(await removal).toEqual({ reason: 'write-failed' })
    expect(devices.unsaved()).toBe('removal-unsaved')
    file.failWrites = false
    await devices.save()
    expect([file.stored, devices.unsaved()]).toEqual([[], undefined])
    entries.unreadable = false
    await devices.check()
    expect(devices.recognize(token)).toBeUndefined()
  })

  it('lässt auch ein Gerät nicht in die Datei, dessen Kopplung den kaputten Bestand gerade erst liest', async () => {
    const { devices, file, entries } = deviceStock()
    file.broken = true
    await devices.start()
    const read = file.read.bind(file)
    let removal: Promise<unknown> | undefined
    file.read = async () => {
      file.read = read
      removal = devices.revokeAll()
      return read()
    }
    expect(await devices.pair('Neu')).toEqual({ reason: 'not-saved' })
    expect(await removal).toEqual({ ok: true })
    expect([file.stored, devices.notices()]).toEqual([[], []])
    expect(entries.entries.some(({ kind }) => kind === 'device-paired')).toBe(false)
  })

  it('leert auch einen kaputten Bestand', async () => {
    const { devices, file } = deviceStock()
    file.broken = true
    await devices.start()
    expect(await devices.revokeAll()).toEqual({ ok: true })
    expect(file.broken).toBe(false)
    expect(devices.notices()).toEqual([])
  })
})

describe('Entfernen und Entziehen, ohne den Bestand zu kennen', () => {
  it('nennt ein Gerät, das auch das wieder lesbare Journal nicht kennt, nicht gefunden', async () => {
    const { start, names, block, folder } = await onDisk()
    const restore = await block(join(folder, 'grants-0001.jsonl'))
    const devices = await start()
    await restore()
    const unknown = crypto.randomUUID()
    expect(await devices.revoke(unknown)).toEqual({ reason: 'not-found' })
    expect(devices.unsaved()).toBeUndefined()
    expect(devices.list()).toHaveLength(2)
    expect(await names()).toEqual(['iPhone', 'Pixel'])
  })

  it('gewinnt gegen einen Abgleich, der den Bestand gerade liest', async () => {
    const { file, entries } = deviceStock()
    const before = deviceStock({ file, entries })
    await before.devices.start()
    const lost = await pairOne(before.devices)
    const { id } = file.stored[0]!
    const { devices } = deviceStock({ file, entries })
    const read = file.read.bind(file)
    let removal: Promise<unknown> | undefined
    file.read = async () => {
      file.read = read
      const stored = await read()
      removal = devices.revoke(id)
      return stored
    }
    await devices.start()
    expect(devices.recognize(lost)).toBeUndefined()
    expect(await removal).toEqual({ ok: true })
    expect(file.stored).toEqual([])
    expect(devices.unsaved()).toBeUndefined()
  })
})
