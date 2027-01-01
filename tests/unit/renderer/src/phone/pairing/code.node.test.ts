// Den Zugangscode aus eingefügtem Text lesen und Eingaben am einen Feld deuten (remote-control/435).
import { expect, it } from 'vitest'
import { afterInput, codeIn } from '@src/renderer/src/phone/pairing/code'

it.each([
  ['123456', '123456'],
  ['123 456', '123456'],
  ['123-456\n', '123456'],
  ['12-34-56', undefined],
  ['2026-12', undefined],
  ['2026-12-29, Code 123456', '123456'],
  ['123\n456', '123456'],
  ['Zugangscode: 123 456.', '123456'],
  ['12345', undefined],
  ['0171 123 456', undefined],
  ['123 456 78', undefined],
  ['Tel. 0171 1234567, Code 123 456', '123456'],
  ['123 456\n29.12.', '123456'],
  ['1234567', undefined],
  ['0171/123456', undefined],
  ['(0171) 123456', undefined],
  ['0171 - 123456', undefined],
  ['0171.123456', undefined],
  ['0171 123\n456', undefined],
  ['Rechner 7\n123456', '123456'],
  ['Rechner 7\r\n123 456', '123456'],
  ['123456/78', undefined],
  ['Code 123456. 10 Minuten', '123456'],
  ['Code 123456 (10 Minuten)', '123456'],
  ['', undefined],
  ['kein Code', undefined]
])('findet in „%s“ %s', (text, code) => expect(codeIn(text)).toBe(code))

it('unterscheidet Tippen, Löschen und einen Vorschlag der Tastatur', () => {
  expect(afterInput('12', '123')).toEqual({ typed: '123' })
  expect(afterInput('12', '12a')).toEqual({ typed: '12' })
  expect(afterInput('12', '1')).toEqual({ typed: '1' })
  expect(afterInput('123456', '')).toEqual({ typed: '' })
  expect(afterInput('12', '12654321')).toEqual({ inserted: '654321' })
  expect(afterInput('', '654321')).toEqual({ inserted: '654321' })
  // Der Vorschlag ersetzt, was schon dasteht, und beginnt zufällig gleich.
  expect(afterInput('123', '123456')).toEqual({ inserted: '123456' })
})
