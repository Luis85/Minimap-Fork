/** Namen, wie `git` sie ohne `-z` schreibt (git/08). */
import { expect, it } from 'vitest'
import { unquoted } from '@src/shared/git/quoted-path'

it.each([
  ['src/a.ts', 'src/a.ts'],
  ['mit leer zeichen.ts\t', 'mit leer zeichen.ts'],
  ['"gr\\303\\266\\303\\237e.txt"', 'größe.txt'],
  ['"größe\\t.txt"', 'größe\t.txt'],
  ['"a\\\\b\\"c"', 'a\\b"c'],
  ['"x\\033y"', 'x\u001by']
])('%s', (said, name) => {
  expect(unquoted(said)).toBe(name)
})
