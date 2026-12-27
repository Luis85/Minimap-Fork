/**
 * Konformitätssuite für den Port `DeviceFile` (agenten-zugriff/59): was jede Datei der gekoppelten Geräte zusagt, der
 * Adapter mit Dateien (`nodeDeviceFile` in `src/main/adapters/app-data/device-file.ts`) wie der Ersatz `memoryDeviceFile`
 * aus `tests/fakes/devices.ts`. Eine Umsetzung bringt eine Fabrik mit, die eine Datei ohne Einträge öffnet.
 */
import { describe, expect, it } from 'vitest'
import type { DeviceFile, StoredDevice } from '../../src/main/ports/devices'

export const storedDevice = (name = 'iPhone'): StoredDevice => ({
  ...{ id: crypto.randomUUID(), name, hash: 'a'.repeat(64), pairedAt: 1_000, until: 2_000 },
  ...{ control: true, start: false }
})

export function deviceFileConformance(name: string, open: () => Promise<DeviceFile> | DeviceFile) {
  describe(`DeviceFile: ${name}`, () => {
    it('liest ohne Datei eine leere Liste und kennt keinen alten Bestand', async () => {
      const file = await open()
      expect(await file.read()).toEqual([])
      expect(await file.moveOld()).toBe('none')
    })

    it('liest die geschriebene Liste genau so wieder, und eine neue ersetzt sie ganz', async () => {
      const file = await open()
      const entries = [storedDevice(), storedDevice('Pixel')]
      expect(await file.write(entries)).toEqual({ ok: true })
      expect(await file.read()).toEqual(entries)
      expect(await file.write([])).toEqual({ ok: true })
      expect(await file.read()).toEqual([])
    })
  })
}
