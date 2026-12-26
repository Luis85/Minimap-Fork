import { describe, expect, it } from 'vitest'
import { readSetting } from '@src/shared/setting-definitions/read'
import { exampleSettings } from '@tests/support/example-settings'

describe('Der geltende Wert', () => {
  const plain = exampleSettings['core.exampleToggle']
  const server = exampleSettings['core.exampleServer']

  it('ist der gespeicherte, sonst die Vorgabe, auch mit Rechten', () => {
    expect(readSetting(plain, { value: false })).toEqual({ value: false, source: 'stored' })
    expect(readSetting(plain, 'missing')).toEqual({ value: true, source: 'default' })
    expect(readSetting(server, 'missing')).toEqual({ value: true, source: 'default' })
  })

  it.each(['unreadable', { value: 'kaputt' }] as const)(
    'fällt bei %j auf die Vorgabe, mit Rechten auf den strengsten Wert, der ein anderer ist',
    (stored) => {
      expect(readSetting(plain, stored)).toEqual({ value: true, source: 'default', invalid: true })
      expect(readSetting(server, stored)).toEqual({ value: false, source: 'strictest', invalid: true })
    }
  )

  it('behält aus Listen ohne Rechte die gültigen Einträge', () => {
    expect(readSetting(exampleSettings['core.exampleList'], { value: ['files', 7, 'x y'] }).value).toEqual(['files'])
    expect(readSetting(exampleSettings['core.exampleNamed'], { value: { a: 8, b: 'x', '': 3 } }).value).toEqual({
      a: 8
    })
    expect(readSetting(exampleSettings['core.exampleThresholds'], { value: [1, 'x', 3] })).toMatchObject({
      value: [70, 85, 95],
      invalid: true
    })
  })

  it('verwirft mit Rechten den ganzen Wert, wenn ein Eintrag ungültig ist', () => {
    const access = exampleSettings['core.exampleAccess']
    expect(readSetting(access, { value: { a: 'see', b: 'aus' } })).toEqual({
      value: {},
      source: 'strictest',
      invalid: true
    })
  })

  it.each(['constructor', 'prototype', '__proto__'])(
    'verwirft einen Eintrag namens %s nie still: mit Rechten gilt der strengste Wert, sonst bleibt der Rest',
    (name) => {
      const stored = (value: string) => ({ value: JSON.parse(`{"a":${value},"${name}":${value}}`) as unknown })
      expect(readSetting(exampleSettings['core.exampleAccess'], stored('"off"'))).toEqual({
        value: {},
        source: 'strictest',
        invalid: true
      })
      expect(readSetting(exampleSettings['core.exampleNamed'], stored('8')).value).toEqual({ a: 8 })
    }
  )
})
