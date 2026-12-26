/** Wann `minimap serve` an diesem Prozess fragen darf (agenten-zugriff/46): nur, wo ein Mensch liest und tippt. */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { hostServe } from '@src/main/app/minimap-serve-host'

vi.mock('@src/main/adapters/terminal-input', () => ({ terminalInput: () => 'Terminal' }))

const before = { stdin: process.stdin.isTTY, stdout: process.stdout.isTTY }
const attach = (stdin: boolean, stdout: boolean) => {
  process.stdin.isTTY = stdin
  process.stdout.isTTY = stdout
}
beforeEach(() => attach(true, true))
afterEach(() => attach(before.stdin, before.stdout))

it('fragt mit Terminal an Eingabe und Ausgabe', () => {
  expect(hostServe({ env: {} }).input).toBe('Terminal')
})

it.each([
  [false, true],
  [true, false],
  [false, false]
])('fragt nicht, wenn eins davon umgeleitet ist (%s, %s)', (stdin, stdout) => {
  attach(stdin, stdout)
  expect(hostServe({ env: {} }).input).toBeUndefined()
})

it('fragt nicht mit dem Token einer Session in der Umgebung, wie minimap token', () => {
  expect(hostServe({ env: { MINIMAP_AGENT_TOKEN: 'mma_x' } }).input).toBeUndefined()
})
