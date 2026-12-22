import { afterEach, describe, expect, it } from 'vitest'
import { useLanguage } from '@src/shared/i18n/current'
import {
  SANDBOX_ID,
  sandboxFolderName,
  sandboxIdFrom,
  sandboxIdOf,
  stagingFolderName
} from '@src/shared/sandbox/folder-name'
import { parseSandboxMarker, SANDBOX_MARKER_PATH, sandboxMarkerText } from '@src/shared/sandbox/marker'
import { sandboxFailureOf } from '@src/shared/sandbox/model'
import { sandboxName } from '@src/shared/sandbox/name'

const marker = { id: 'abc234', createdAt: 1_800_000_000_000, profile: 'p1', firstCommit: 'a'.repeat(40) }

describe('Markierung einer Sandbox', () => {
  it('liegt unter .minimap und liest sich, wie sie geschrieben wurde', () => {
    expect(SANDBOX_MARKER_PATH).toBe('.minimap/sandbox.json')
    expect(parseSandboxMarker(sandboxMarkerText(marker))).toEqual({ version: 1, ...marker })
  })

  it('stört sich nicht an unbekannten Feldern und einer BOM', () => {
    const text = `\uFEFF${JSON.stringify({ version: 1, ...marker, notDeleted: 'changes' })}`
    expect(parseSandboxMarker(text)).toMatchObject(marker)
  })

  it.each([
    ['leer', ''],
    ['kein JSON', '{ kaputt'],
    ['kein Objekt', '[]'],
    ['neuere Fassung', JSON.stringify({ version: 2, ...marker })],
    ['ohne Kennung', JSON.stringify({ version: 1, ...marker, id: undefined })],
    ['fremde Kennung', JSON.stringify({ version: 1, ...marker, id: '../../x' })],
    ['Zeit als Text', JSON.stringify({ version: 1, ...marker, createdAt: 'heute' })],
    ['Zeit außerhalb', JSON.stringify({ version: 1, ...marker, createdAt: 9e15 })],
    ['leeres Profil', JSON.stringify({ version: 1, ...marker, profile: '' })],
    ['kein Hash', JSON.stringify({ version: 1, ...marker, firstCommit: 'HEAD' })]
  ])('gilt nicht: %s', (_name, text) => {
    expect(parseSandboxMarker(text)).toBeUndefined()
  })
})

describe('Namen im Sandbox-Ordner', () => {
  it('macht aus jedem Byte ein Zeichen und liest die Kennung zurück', () => {
    for (let byte = 0; byte < 256; byte++) {
      const id = sandboxIdFrom(new Uint8Array(6).fill(byte))
      expect(id).toMatch(SANDBOX_ID)
      expect(sandboxIdOf(sandboxFolderName(id))).toBe(id)
    }
  })

  it('erkennt nur fertige Sandboxes', () => {
    for (const name of [
      stagingFolderName('abc234'),
      'sandbox-',
      'sandbox-abc23',
      'sandbox-abc2345',
      'sandbox-ABC234',
      'projekt'
    ])
      expect(sandboxIdOf(name)).toBeUndefined()
  })
})

describe('Angezeigter Name', () => {
  afterEach(() => useLanguage('de'))

  it('nennt Datum und Uhrzeit in der Sprache der App', () => {
    const at = new Date(2026, 11, 22, 14, 5).getTime()
    expect(sandboxName(at)).toBe('Sandbox · 22.12.2026 14:05')
    useLanguage('en')
    expect(sandboxName(at)).toMatch(/^Sandbox · Dec 22, 2026 2:05\sPM$/)
  })
})

it('fasst die Gründe des Datei-Ports zusammen', () => {
  expect(sandboxFailureOf('no-space')).toBe('no-space')
  expect(sandboxFailureOf('denied')).toBe('denied')
  expect(sandboxFailureOf('read-only')).toBe('denied')
  expect(sandboxFailureOf('locked')).toBe('failed')
  expect(sandboxFailureOf(undefined)).toBe('failed')
})
