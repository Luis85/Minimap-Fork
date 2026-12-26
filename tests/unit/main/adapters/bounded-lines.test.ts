import { expect, it } from 'vitest'
import { boundedLines } from '@src/main/adapters/bounded-lines'

function read(max: number, ...chunks: string[]): string[] {
  const lines: string[] = []
  const take = boundedLines(max, (line) => void lines.push(line))
  for (const chunk of chunks) take(chunk)
  return lines
}

it('setzt eine Zeile aus Stücken zusammen und trennt mehrere in einem Stück', () => {
  expect(read(10, 'st', 'o', 'p\n')).toEqual(['stop'])
  expect(read(10, 'a\r\n\nstop\nre')).toEqual(['a', '', 'stop'])
})

it('eine zu lange Zeile fällt ganz weg, auch ihr Ende; die nächste zählt wieder', () => {
  expect(read(4, 'xxxxx', 'xstop', '\nstop\n')).toEqual(['stop'])
  expect(read(4, 'xxxxxstop\nstop\n')).toEqual(['stop'])
  expect(read(4, 'stop\n')).toEqual(['stop'])
})

it('hält von einer Zeile ohne Ende nichts und braucht dafür nur lineare Zeit', () => {
  const chunk = 'x'.repeat(64 * 1024)
  expect(read(256, ...Array.from({ length: 2_000 }, () => chunk), '\nstop\n')).toEqual(['stop'])
})
