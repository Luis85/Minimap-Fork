/** Was mit der Datei einer Akte geschieht, wenn `scripts/lib/record-file.mjs` sie ersetzt: auf dem echten System. */
import { chmodSync, lstatSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs'
import { symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { withRecordLock } from '../../../scripts/lib/record-file.mjs'

let folder = ''
let file = ''
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'minimap-akte-datei-'))
  file = join(folder, 'a.md')
  writeFileSync(file, 'alt')
})
afterEach(() => rmSync(folder, { recursive: true, force: true, maxRetries: 5 }))

const change = (text: string, to = file) =>
  withRecordLock(folder, (write) => write({ file: to, from: file, text, before: readFileSync(file) }))

it('ersetzt sie, auch unter neuem Namen, und lässt keine Hilfsdatei zurück', () => {
  change('neu')
  expect(readFileSync(file, 'utf8')).toBe('neu')
  change('neuer', join(folder, 'b.md'))
  expect(readdirSync(folder)).toEqual(['b.md'])
  expect(readFileSync(join(folder, 'b.md'), 'utf8')).toBe('neuer')
})

describe.skipIf(process.platform === 'win32')('mit Rechten und Verweisen', () => {
  it('behält ihre Rechte', () => {
    chmodSync(file, 0o640)
    change('neu')
    expect(statSync(file).mode & 0o777).toBe(0o640)
  })

  it('bleibt ein Verweis, und sein Ziel bekommt den neuen Stand', () => {
    const target = join(folder, 'ziel.txt')
    writeFileSync(target, 'alt')
    rmSync(file)
    symlinkSync(target, file)
    change('neu')
    expect(lstatSync(file).isSymbolicLink()).toBe(true)
    expect(readFileSync(target, 'utf8')).toBe('neu')
  })
})
