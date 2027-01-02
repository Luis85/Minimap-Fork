import { expect, it } from 'vitest'
import { fitsPattern } from '@src/shared/path-pattern'

it.each([
  ['src/a.ts', 'src/a.ts', true],
  ['src/a.ts', 'src/b.ts', false],
  ['src', 'src/tief/a.ts', true],
  ['src/', 'src/a.ts', true],
  ['src', 'src2/a.ts', false],
  ['src/*.ts', 'src/a.ts', true],
  ['src/*.ts', 'src/tief/a.ts', false],
  ['src/**/*.ts', 'src/a.ts', true],
  ['src/**/*.ts', 'src/sehr/tief/a.ts', true],
  ['src/**', 'src/sehr/tief/a.ts', true],
  ['**/a.ts', 'a.ts', true],
  ['**/tests/**', 'x/tests/y/a.ts', true],
  ['src/*-check*.ts', 'src/pull-checks.ts', true],
  ['src/a.b', 'src/axb', false],
  ['src/a.ts/mehr', 'src/a.ts', false]
])('%s und %s: %s', (pattern, path, fits) => {
  expect(fitsPattern(pattern, path)).toBe(fits)
})

it('bleibt auch bei einem ungünstigen Muster schnell', () => {
  const started = performance.now()
  expect(fitsPattern('*a'.repeat(100) + 'b', 'a'.repeat(4_000))).toBe(false)
  expect(fitsPattern('**/'.repeat(100) + 'b', 'a/'.repeat(1_000) + 'c')).toBe(false)
  expect(performance.now() - started).toBeLessThan(1_000)
})
