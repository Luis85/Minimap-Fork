// Ein Ausschnitt der Zeilen einer Textdatei auf der Platte, ohne sie ganz zu laden (ollama-integration/05, G14).
import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { absolutePath, entryPath, type AbsolutePath } from '@src/shared/brands'

let folder: AbsolutePath
const read = (name: string, from: number, count: number, maxBytes?: number) =>
  environmentFiles.readLines(folder, entryPath(name), { from, count }, maxBytes ? { maxBytes } : {})

// Über 1 MB und über mehrere Stücke von 64 KiB: rund 2,4 MB in 100 000 Zeilen.
const big = Array.from({ length: 100_000 }, (_, index) => `zeile ${index + 1} ${'x'.repeat(14)}`).join('\n') + '\n'

beforeAll(async () => {
  folder = absolutePath(await realpath(await mkdtemp(join(tmpdir(), 'minimap-read-lines-'))))
  await writeFile(join(folder, 'gross.txt'), big)
  await writeFile(join(folder, 'klein.txt'), 'eins\r\nzwei\n\ndrei')
  await writeFile(join(folder, 'leer.txt'), '')
  await writeFile(join(folder, 'binär.bin'), Buffer.from([0x61, 0x00, 0x62]))
  await writeFile(join(folder, 'latin1.txt'), Buffer.from([0x61, 0xe4, 0x0a]))
  await writeFile(join(folder, 'lang.txt'), 'y'.repeat(200_000) + '\nzwei\n')
  await mkdir(join(folder, 'ordner'))
})

afterAll(() => rm(folder, { recursive: true, force: true }))

describe('readLines (Datei-Port)', () => {
  it('liest einen Ausschnitt aus einer Datei über 1 MB; die Zahl aller Zeilen bleibt offen', async () => {
    expect(big.length).toBeGreaterThan(1_000_000)
    expect(await environmentFiles.readText(folder, entryPath('gross.txt'))).toEqual({ reason: 'too-large' })
    expect(await read('gross.txt', 50_001, 2)).toEqual({
      lines: [`zeile 50001 ${'x'.repeat(14)}`, `zeile 50002 ${'x'.repeat(14)}`],
      more: true
    })
    expect(await read('gross.txt', 99_999, 5)).toEqual({
      lines: [`zeile 99999 ${'x'.repeat(14)}`, `zeile 100000 ${'x'.repeat(14)}`],
      more: false,
      total: 100_000
    })
    expect(await read('gross.txt', 100_001, 5)).toEqual({ lines: [], more: false, total: 100_000 })
  })

  it('nennt bei kleinen Dateien die Zahl aller Zeilen; `\\r\\n` und ein letztes Zeilenende wie bei readText', async () => {
    expect(await read('klein.txt', 1, 2)).toEqual({ lines: ['eins', 'zwei'], more: true, total: 4 })
    expect(await read('klein.txt', 3, 10)).toEqual({ lines: ['', 'drei'], more: false, total: 4 })
    expect(await read('leer.txt', 1, 10)).toEqual({ lines: [], more: false, total: 0 })
  })

  it('kürzt eine sehr lange Zeile, statt sie ganz zu halten', async () => {
    const range = await read('lang.txt', 1, 2)
    expect(range).toMatchObject({ lines: ['y'.repeat(65_536), 'zwei'], more: false, total: 2 })
  })

  it('gibt die Gründe des Ports: kein Text, Ordner, fehlt, zu groß, draußen', async () => {
    expect(await read('binär.bin', 1, 10)).toEqual({ reason: 'not-text' })
    expect(await read('latin1.txt', 1, 10)).toEqual({ reason: 'not-text' })
    expect(await read('ordner', 1, 10)).toEqual({ reason: 'not-a-file' })
    expect(await read('fehlt.txt', 1, 10)).toEqual({ reason: 'missing' })
    expect(await read('gross.txt', 1, 10, 1000)).toEqual({ reason: 'too-large' })
    expect(await read('../x.txt', 1, 10)).toEqual({ reason: 'outside' })
  })
})
