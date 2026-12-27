/**
 * Der Bestand der gekoppelten Geräte und das Journal der Erteilungen als echte Dateien (agenten-zugriff/59), die sich einzeln
 * oder samt Ordner unlesbar machen lassen, ohne Rechte, denn die gelten für root nicht.
 */
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { onTestFinished } from 'vitest'
import { nodeDeviceFile } from '@src/main/adapters/app-data/device-file'
import { fileGrantJournal } from '@src/main/adapters/grant-journal'
import type { StoredDevice } from '@src/main/ports/devices'
import { deviceStock, pairOne } from '@tests/support/device-stock'

/** Zwei gekoppelte Geräte auf der Platte; jede Zeile des Journals beginnt eine neue Datei. */
export async function devicesOnDisk() {
  const root = await mkdtemp(join(tmpdir(), 'minimap-unread-'))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  const folder = join(root, 'agent-api')
  const path = join(folder, 'devices.json')
  /** Noch einmal über denselben Dateien ist ein Neustart. */
  const stock = () => {
    const file = nodeDeviceFile(path, join(root, 'alt.json'))
    return deviceStock({ file: file as never, entries: fileGrantJournal(folder, 1) as never })
  }
  const start = async () => {
    const { devices } = stock()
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
  return { devices, stock, start, lost, kept, names, block, detach, folder, path }
}
