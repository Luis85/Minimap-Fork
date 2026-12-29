/**
 * Ein Stromausfall lässt sich nicht nachstellen, die Reihenfolge schon (agenten-zugriff/59): `writePrivateFile` sichert die
 * Bytes vor dem Umbenennen und den Ordner danach.
 */
import { mkdtemp, open, readdir, readFile, rename, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { writePrivateFile } from '@src/main/adapters/private-file'

vi.mock('node:fs/promises', async (original) => {
  const real = await original<typeof import('node:fs/promises')>()
  return { ...real, open: vi.fn(real.open), rename: vi.fn(real.rename) }
})

let root: string
let steps: string[]
/** Womit `fsync` der Datei scheitert. */
let refused: string | undefined

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'private-sync-'))
  steps = []
  refused = undefined
  const real = await vi.importActual<typeof import('node:fs/promises')>('node:fs/promises')
  vi.mocked(open).mockImplementation(async (path, ...rest) => {
    const handle = await real.open(path, ...rest)
    const sync = handle.sync.bind(handle)
    handle.sync = async () => {
      steps.push(path === root ? 'Ordner' : 'Datei')
      if (path !== root && refused) throw Object.assign(new Error('fsync'), { code: refused })
      await sync()
    }
    return handle
  })
  vi.mocked(rename).mockImplementation(async (from, to) => {
    steps.push('Umbenennen')
    await real.rename(from, to)
  })
})

afterEach(() => rm(root, { recursive: true, force: true }))

describe('writePrivateFile', () => {
  it('sichert erst die Bytes, benennt dann um und sichert danach den Ordner', async () => {
    expect(await writePrivateFile(join(root, 'devices.json'), 'neu')).toEqual({ ok: true })
    // Unter Windows lässt sich ein Ordner nicht sichern.
    expect(steps.filter((step) => step !== 'Ordner')).toEqual(['Datei', 'Umbenennen'])
    if (process.platform !== 'win32') expect(steps.at(-1)).toBe('Ordner')
  })

  it.each(['EINVAL', 'EISDIR'])('schreibt auch auf ein Dateisystem ohne fsync (%s)', async (code) => {
    refused = code
    expect(await writePrivateFile(join(root, 'devices.json'), 'neu')).toEqual({ ok: true })
    expect(await readFile(join(root, 'devices.json'), 'utf8')).toBe('neu')
  })

  it('behält die alte Datei und nennt den Code, wenn die Bytes nicht sicher stehen', async () => {
    const file = join(root, 'devices.json')
    await writePrivateFile(file, 'alt')
    refused = 'EIO'
    expect(await writePrivateFile(file, 'neu')).toEqual({ reason: 'write-failed', code: 'EIO' })
    expect(await readFile(file, 'utf8')).toBe('alt')
    expect(await readdir(root)).toEqual(['devices.json'])
  })
})
