/**
 * Dateien nur für den eigenen Nutzer (`src/main/adapters/private-file.ts`): ganz oder gar nicht geschrieben, ohne
 * übrige Zwischendatei, Rechte 0600 unter macOS und Linux.
 */
import { chmod, mkdtemp, readdir, readFile, rm, stat, utimes, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { removePrivateFile, tightenPrivateFile, writePrivateFile } from '@src/main/adapters/private-file'

const posix = process.platform !== 'win32'
let root: string

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'private-file-'))
})

afterEach(async () => {
  await rm(root, { recursive: true, force: true })
})

describe('writePrivateFile', () => {
  it('legt den Ordner an, schreibt den Inhalt und lässt keine Zwischendatei zurück', async () => {
    const file = join(root, 'neu', 'token.json')
    expect(await writePrivateFile(file, 'eins')).toEqual({ ok: true })
    expect(await writePrivateFile(file, 'zwei')).toEqual({ ok: true })
    expect(await readFile(file, 'utf8')).toBe('zwei')
    expect(await readdir(join(root, 'neu'))).toEqual(['token.json'])
  })

  it.skipIf(!posix)('schreibt mit 0600 in einen Ordner 0700', async () => {
    const file = join(root, 'neu', 'token.json')
    await writePrivateFile(file, 'x')
    expect((await stat(file)).mode & 0o777).toBe(0o600)
    expect((await stat(join(root, 'neu'))).mode & 0o777).toBe(0o700)
  })

  it('scheitert ohne Ausnahme, wenn der Ordner eine Datei ist, und nennt nur den Fehlercode des Systems', async () => {
    await writeFile(join(root, 'belegt'), '')
    const failed = await writePrivateFile(join(root, 'belegt', 'token.json'), 'x')
    expect(failed).toEqual({ reason: 'write-failed', code: expect.stringMatching(/^E[A-Z]+$/) })
  })
})

describe('Entwürfe nach einem Absturz', () => {
  const id = '0b8f6a52-3f3e-4a53-9d0e-7a3a6d1c2b4f'
  /** Liegt da, als wäre das Schreiben vor zwei Stunden (`old`) oder gerade eben abgebrochen. */
  async function left(name: string, old: boolean) {
    await writeFile(join(root, name), 'geheim')
    const at = new Date(Date.now() - (old ? 2 * 60 * 60 * 1000 : 0))
    await utimes(join(root, name), at, at)
  }

  it('nimmt das nächste Schreiben mit, aber nur eigene und nur alte', async () => {
    await left(`chat.json.${id}`, true)
    await left('chat.json.part', true)
    await left(`chat.json.${id.replace('0b', '1c')}`, false)
    await left(`anderer.json.${id}`, true)
    await left('chat.json.bak', true)
    await writePrivateFile(join(root, 'chat.json'), 'neu')
    expect((await readdir(root)).toSorted()).toEqual(
      [`anderer.json.${id}`, 'chat.json', 'chat.json.bak', `chat.json.${id.replace('0b', '1c')}`].toSorted()
    )
  })

  it('nimmt das Löschen alle mit, auch frische', async () => {
    await left(`chat.json.${id}`, false)
    await left('chat.json', false)
    await left(`anderer.json.${id}`, true)
    expect(await removePrivateFile(join(root, 'chat.json'))).toBe(true)
    expect(await readdir(root)).toEqual([`anderer.json.${id}`])
    expect(await removePrivateFile(join(root, 'fehlt', 'chat.json'))).toBe(true)
  })
})

describe('tightenPrivateFile', () => {
  it.skipIf(!posix)('nimmt Gruppe und anderen die Rechte', async () => {
    const file = join(root, 'offen')
    await writeFile(file, '')
    await chmod(file, 0o644)
    await tightenPrivateFile(file)
    expect((await stat(file)).mode & 0o777).toBe(0o600)
  })

  it('lässt eine fehlende Datei in Ruhe', async () => {
    await expect(tightenPrivateFile(join(root, 'fehlt'))).resolves.toBeUndefined()
  })
})
