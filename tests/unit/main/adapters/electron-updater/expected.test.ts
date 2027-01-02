/** Einmaliger Hinweis nach der Übergabe an den Installer (updates/05). */
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it, onTestFinished } from 'vitest'
import { expectedUpdate } from '@src/main/adapters/electron-updater/expected'

function folder() {
  const root = mkdtempSync(join(tmpdir(), 'minimap-expected-'))
  onTestFinished(() => rmSync(root, { recursive: true, force: true }))
  return root
}

it('meldet beim nächsten Start nur die zuletzt übergebene Version und nur einmal', () => {
  const root = join(folder(), 'updates')
  const before = expectedUpdate(root)
  before.remember('1.0.0-beta.9')
  before.remember('1.0.0-beta.10')
  expect(readdirSync(root)).toEqual(['expected-update.json'])
  expect(expectedUpdate(root).missed('1.0.0-beta.9')).toBe('1.0.0-beta.10')
  expect(expectedUpdate(root).missed('1.0.0-beta.9')).toBeUndefined()
  expect(readdirSync(root)).toEqual([])
})

it.each(['1.0.0-rc.2', '1.0.0', '2.0.0', 'ungültig'])(
  'verbraucht die Erwartung auch ohne Meldung bei %s',
  (current) => {
    const root = folder()
    expectedUpdate(root).remember('1.0.0-rc.2')
    expect(expectedUpdate(root).missed(current)).toBeUndefined()
    expect(readdirSync(root)).toEqual([])
  }
)

it('vergisst eine zurückgenommene Übergabe und schreibt keine ungültige Version', () => {
  const root = folder()
  const marker = expectedUpdate(root)
  marker.remember('1.0.1')
  marker.clear()
  marker.clear()
  marker.remember('v2.0.0')
  expect(readdirSync(root)).toEqual([])
  expect(marker.missed('1.0.0')).toBeUndefined()
})

it.each(['{', '"2.0.0-01"', '{"version":"2.0.0"}', ' '.repeat(1024) + '"2.0.0"'])(
  'verwirft unbrauchbare Hinweise (%#)',
  (raw) => {
    const root = folder()
    writeFileSync(join(root, 'expected-update.json'), raw)
    expect(expectedUpdate(root).missed('1.0.0')).toBeUndefined()
    expect(readdirSync(root)).toEqual([])
  }
)

it('ein ungeeigneter Speicherort unterbricht weder Start noch Übergabe', () => {
  const root = folder()
  const file = join(root, 'datei')
  writeFileSync(file, '')
  const marker = expectedUpdate(file)
  marker.remember('2.0.0')
  expect(marker.missed('1.0.0')).toBeUndefined()
  marker.clear()
  expect(readdirSync(root)).toEqual(['datei'])
})
