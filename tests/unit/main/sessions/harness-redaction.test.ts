import { expect, it } from 'vitest'
import { redact, redactionStream } from '@src/main/sessions/harness-interceptors'

it('liest Muster wörtlich und schwärzt auch überlappende Treffer unabhängig von der Reihenfolge', () => {
  const text = 'x abababcd .* bleibt'
  const patterns = ['aba', 'bab', 'bcd', '.*']
  expect(redact(text, patterns)).toBe('x ████████ ██ bleibt')
  expect(redact(text, [...patterns].reverse())).toBe('x ████████ ██ bleibt')
  expect(redact('ababa', ['aba'])).toBe('█████')
  expect(redact('x'.repeat(256), ['x'.repeat(256)])).toBe('█'.repeat(256))
  expect(redact('█x', ['█', 'x'])).not.toMatch(/[█x]/)
})

it('schwärzt dieselben Stellen über jede Folge von zwei Stückgrenzen hinweg und entlässt nie ein Teilgeheimnis', () => {
  const text = '00ababcde11'
  for (let first = 0; first <= text.length; first++) {
    for (let last = first; last <= text.length; last++) {
      const stream = redactionStream(['aba', 'abc', 'cde'])
      const pieces = [
        stream.push(text.slice(0, first)),
        stream.push(text.slice(first, last)),
        stream.push(text.slice(last)),
        stream.finish()
      ]
      expect(pieces.join('')).toBe('00███████11')
      expect(stream.redacted).toBe(true)
      expect(stream.finish()).toBe('')
    }
  }
})

it('übernimmt einen Strom stückweise, hält nur das nötige Ende und trennt keine Zeichenpaare', () => {
  const stream = redactionStream(['abc'])
  expect(stream.push('abc012')).toBe('███0')
  expect(stream.push('😀x')).toBe('12')
  expect(stream.finish()).toBe('😀x')
  const split = redactionStream(['🔐x'])
  const pieces = '🔐x🔐x'.split('').map((unit) => split.push(unit))
  expect(pieces.join('') + split.finish()).toBe('██████')
})

it('behält den geprüften Stand der Muster während des Stroms', () => {
  const patterns = ['privat']
  const stream = redactionStream(patterns)
  expect(stream.push('pri')).toBe('')
  patterns.pop()
  expect(stream.push('vat') + stream.finish()).toBe('██████')
  expect(redact('Text', [])).toBe('Text')
  expect(redact('Text', undefined)).toBe('')
})
