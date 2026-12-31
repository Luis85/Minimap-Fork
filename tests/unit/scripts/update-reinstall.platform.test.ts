/** Der zweite Installationsversuch muss ein beschädigtes AppImage wiederherstellen (updates/08). */
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it, onTestFinished, vi } from 'vitest'
import { reinstall } from '../../e2e/updates/reinstall.mjs'

vi.mock('node:fs', async (original) => {
  const fs = await original<typeof import('node:fs')>()
  return { ...fs, copyFileSync: vi.fn(fs.copyFileSync) }
})

it.runIf(process.platform === 'linux').each([true, false])(
  'prüft nach dem Schaden die tatsächliche Wiederherstellung des AppImage (Kopie wirksam: %s)',
  async (effective) => {
    const folder = mkdtempSync(join(tmpdir(), 'Minimap Neuinstallation-'))
    onTestFinished(() => rmSync(folder, { recursive: true, force: true }))
    const profile = join(folder, 'Profil')
    mkdirSync(profile)
    for (const file of ['setting-values.json', 'environments.json', 'probe.txt'])
      writeFileSync(join(profile, file), file)
    const source = join(folder, 'Paket.AppImage')
    const exe = join(folder, 'Minimap.AppImage')
    // Nach dem ersten Austausch stimmen die Dateien bereits überein. Ohne den Schaden bliebe eine leere Kopierfunktion grün.
    const bytes = Buffer.from('Minimap 0.1.2')
    writeFileSync(source, bytes)
    writeFileSync(exe, bytes)
    const fs = await vi.importActual<typeof import('node:fs')>('node:fs')
    const copy = vi.mocked(copyFileSync).mockReset()
    copy.mockImplementationOnce((from, to) => {
      expect(readFileSync(exe)).toHaveLength(0)
      if (effective) fs.copyFileSync(from, to)
    })
    const verify = vi.fn<(action: string) => Promise<void>>().mockResolvedValue(undefined)
    const result = reinstall({
      folder,
      profile,
      packages: { old: exe, new: source, target: '0.1.2' },
      exe,
      entry: () => undefined,
      verify
    })
    if (effective) {
      await result
      expect(readFileSync(exe)).toEqual(bytes)
      expect(verify).toHaveBeenCalledExactlyOnceWith('reinstalled')
    } else {
      await expect(result).rejects.toMatchObject({ status: 1 })
      expect(verify).not.toHaveBeenCalled()
    }
    expect(copy).toHaveBeenCalledExactlyOnceWith(source, exe)
  }
)
