// Der Gerätebestand, solange er sich nicht lesen lässt (agenten-zugriff/59, A28): Weder eine Kopplung noch ein nachgeholter
// Entzug schreibt über ihn hinweg. Mit den echten Dateien, denn das gedrehte Journal lässt sich anhängen, ohne lesbar zu sein.
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, onTestFinished } from 'vitest'
import { nodeDeviceFile } from '@src/main/adapters/app-data/device-file'
import { fileGrantJournal } from '@src/main/adapters/grant-journal'
import type { StoredDevice } from '@src/main/ports/devices'
import { deviceStock, pairOne } from '@tests/support/device-stock'

/** Zwei gekoppelte Geräte auf der Platte; jede Zeile des Journals beginnt eine neue Datei. */
async function onDisk() {
  const root = await mkdtemp(join(tmpdir(), 'minimap-unread-'))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  const folder = join(root, 'agent-api')
  const path = join(folder, 'devices.json')
  const start = async () => {
    const file = nodeDeviceFile(path, join(root, 'alt.json'))
    const { devices } = deviceStock({ file: file as never, entries: fileGrantJournal(folder, 1) as never })
    await devices.start()
    return devices
  }
  const devices = await start()
  const lost = await pairOne(devices)
  const kept = await pairOne(devices, 'Pixel')
  const names = async () =>
    (JSON.parse(await readFile(path, 'utf8')) as { devices: StoredDevice[] }).devices.map(({ name }) => name)
  /** Ein Ordner statt der Datei lässt sich nicht lesen, auch nicht als root; die Rückgabe stellt sie wieder her. */
  async function block(file: string) {
    await rename(file, `${file}.fort`)
    await mkdir(file)
    return async () => {
      await rm(file, { recursive: true })
      await rename(`${file}.fort`, file)
    }
  }
  /** Der ganze Ordner ist nicht erreichbar; `as` ist, was statt seiner da steht. */
  async function detach(as: 'file' | 'nothing') {
    await rename(folder, `${folder}.fort`)
    if (as === 'file') await writeFile(folder, '')
    return async () => {
      await rm(folder, { recursive: true, force: true })
      await rename(`${folder}.fort`, folder)
    }
  }
  return { devices, start, lost, kept, names, block, detach, folder, path }
}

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

  it('während eines Abgleichs, der nichts lesen kann, leert den Bestand nicht', async () => {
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
    expect(await removal).toEqual({ reason: 'write-failed' })
    expect(await granting).toEqual({ reason: 'not-saved' })
    expect(file.stored).toHaveLength(2)
    entries.unreadable = false
    await devices.save()
    expect(file.stored).toMatchObject([{ name: 'Pixel' }])
    expect(devices.recognize(kept)).toBeDefined()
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

  it('leert auch einen kaputten Bestand', async () => {
    const { devices, file } = deviceStock()
    file.broken = true
    await devices.start()
    expect(await devices.revokeAll()).toEqual({ ok: true })
    expect(file.broken).toBe(false)
    expect(devices.notices()).toEqual([])
  })
})
