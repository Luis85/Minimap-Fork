import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { parse, stringify } from 'yaml'
import { packageFileName } from '../../../scripts/lib/ci-package.mjs'
import { copyUpdateFiles } from '../../../scripts/lib/update-files.mjs'

const version = '1.0.0'
const dirs: string[] = []
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})

function build(platform: string, feed: string) {
  const source = mkdtempSync(join(tmpdir(), 'minimap-updates-'))
  dirs.push(source)
  const target = join(source, 'out')
  mkdirSync(target)
  const name = packageFileName(platform, version, 'abc1234')
  const bytes = Buffer.from([1, 2, 3, 0, 0, 0, 2])
  const file = {
    url: name,
    size: bytes.length,
    sha512: createHash('sha512').update(bytes).digest('base64'),
    ...(platform === 'linux' && { blockMapSize: 2 })
  }
  writeFileSync(join(target, name), bytes)
  const manifest = (more: object = {}) =>
    writeFileSync(join(source, feed), stringify({ version, files: [{ ...file, ...more }] }))
  manifest()
  return { source, target, name, manifest, copy: () => copyUpdateFiles(source, target, platform, version, name) }
}

describe('Update-Pakete', () => {
  it('hält den Feed beim lokalen Bau aus und die Abhängigkeiten auf den vereinbarten Fassungen', () => {
    const read = (file: string) => parse(readFileSync(file, 'utf8'))
    expect(read('electron-builder.local.yml')).toEqual({ extends: './electron-builder.yml', publish: null })
    expect(read('electron-builder.yml').publish).toEqual({ provider: 'github', owner: 'MichaelKayos', repo: 'Minimap' })
    const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
    expect(pkg.devDependencies['electron-builder']).toBe('27.0.0-alpha.17')
    expect(pkg.dependencies['electron-updater']).toBe('7.0.0-alpha.17')
    for (const id of ['win', 'mac', 'linux'])
      expect(pkg.scripts['build:' + id]).toContain('--config electron-builder.local.yml')
  })

  it.each([
    ['win32', 'latest.yml'],
    ['darwin', 'latest-mac.yml']
  ] as const)('legt Manifest und Blockmap unter ihrem ursprünglichen Namen ab (%s)', (platform, feed) => {
    const { source, target, name, copy } = build(platform, feed)
    const map = name + '.blockmap'
    expect(copy).toThrow()
    writeFileSync(join(source, map), 'map')
    copy()
    for (const file of [feed, map]) expect(readFileSync(join(target, file))).toEqual(readFileSync(join(source, file)))
  })

  it('prüft Blockmap, Namen, Größe und Hash des AppImage vor dem Kopieren', () => {
    const feed = 'latest-linux.yml'
    const { target, manifest, copy } = build('linux', feed)
    for (const change of [{ blockMapSize: 1 }, { url: 'fremd' }, { size: 12 }, { sha512: 'anders' }]) {
      manifest(change)
      expect(copy).toThrow()
      expect(existsSync(join(target, feed))).toBe(false)
    }
    manifest()
    copy()
    expect(existsSync(join(target, feed))).toBe(true)
  })
})
