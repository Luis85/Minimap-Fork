/** Die Eingabe am Terminal (agenten-zugriff/46) mit einem Strom statt eines Terminals; das echte prüft das E2E. */
import { EventEmitter } from 'node:events'
import { PassThrough } from 'node:stream'
import type { ReadStream } from 'node:tty'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { terminalInput } from '@src/main/adapters/terminal-input'
import { terminalMode } from '@src/main/adapters/terminal-mode'
import type { PlatformId } from '@src/main/ports/host-platform'

beforeEach(() => void vi.useFakeTimers({ toFake: ['setTimeout'] }))
afterEach(() => void vi.useRealTimers())

function setup(system: PlatformId = 'linux') {
  const modes: boolean[] = []
  const stream = new PassThrough()
  const stdin = Object.assign(stream, { setRawMode: (raw: boolean) => (modes.push(raw), stream) })
  const tty = stdin as unknown as ReadStream
  const input = terminalInput(tty, system, terminalMode(tty, new EventEmitter()))
  const interrupt = vi.fn()
  const tick = () => new Promise((resolve) => setImmediate(resolve))
  return {
    ...{ input, stream, modes, interrupt, tick },
    async discard(typed = '') {
      if (typed) stream.write(typed)
      const found = input.discard(interrupt)
      await tick()
      await vi.advanceTimersByTimeAsync(50)
      return found
    }
  }
}

it.each([
  ['', 'nothing'],
  ['15m\n', 'nothing'],
  ['15m\r', 'nothing'],
  ['15m', 'half-line'],
  ['x\n15m', 'half-line']
] as const)('verwirft, was vor der Frage getippt ist: %j', async (typed, found) => {
  const { discard, input, stream, tick, modes } = setup()
  expect(await discard(typed)).toBe(found)
  const lines: string[] = []
  input.lines({ line: (text) => void lines.push(text), end: () => {} })
  expect(modes).toEqual([true, false])
  await tick()
  expect(lines).toEqual([])
  stream.write('1h\n')
  await tick()
  expect(lines).toEqual(['1h'])
})

it('Strg+C in diesem Augenblick geht nicht verloren', async () => {
  const { discard, interrupt } = setup()
  expect(await discard('ab\x03')).toBe('nothing')
  expect(interrupt).toHaveBeenCalledOnce()
})

it('nach dem Abmelden zählt keine Zeile mehr, auch keine aus demselben Stück', async () => {
  const { input, stream, tick } = setup()
  const lines: string[] = []
  const reading = input.lines({
    line(text) {
      lines.push(text)
      reading.dispose()
    },
    end: () => {}
  })
  stream.write('15m\n1h\n')
  await tick()
  expect(lines).toEqual(['15m'])
  expect(stream.isPaused()).toBe(true)
})

it('das Ende der Eingabe meldet sich einmal, ein Rest ohne Enter ist keine Antwort', async () => {
  const { input, stream, tick, discard } = setup()
  const line = vi.fn()
  const end = vi.fn()
  input.lines({ line, end })
  stream.end('15m')
  await tick()
  await tick()
  expect(line).not.toHaveBeenCalled()
  expect(end).toHaveBeenCalledOnce()
  expect(await discard()).toBe('ended')
})

it('ein Lesefehler, wie nach dem Schließen des Terminals, ist auch ein Ende', async () => {
  const { input, stream, tick } = setup()
  const end = vi.fn()
  input.lines({ line: () => {}, end })
  stream.destroy(new Error('EIO'))
  await tick()
  expect(end).toHaveBeenCalledOnce()
})

it.each([
  ['win32', '', 'half-line'],
  ['win32', 'm\r', 'nothing'],
  ['win32', 'm', 'half-line'],
  ['linux', '', 'nothing'],
  ['darwin', '', 'nothing']
] as const)('hört das Lesen ohne Zeile auf, gilt sie unter Windows als angefangen: %s, danach %j', async (...given) => {
  const [system, typed, found] = given
  const { discard, input } = setup(system)
  input.lines({ line: () => {}, end: () => {} }).dispose()
  expect(await discard(typed)).toBe(found)
  // Es bleibt dabei, bis die Zeile zu Ende ist.
  expect(await discard()).toBe(found)
  expect(await discard('\r')).toBe('nothing')
})

it.each([
  ['linux', '\x04', 'nothing'],
  ['linux', 'x\x04', 'half-line'],
  ['darwin', 'x\x04', 'half-line'],
  ['win32', '\x04', 'half-line'],
  ['win32', 'x\x04', 'half-line'],
  ['win32', 'x\x04\r', 'nothing']
] as const)('Strg+D beendet keine angefangene Zeile: %s, %j', async (system, typed, found) => {
  expect(await setup(system).discard(typed)).toBe(found)
})

it('gibt Strg+D den Anfang einer Zeile heraus, läuft sie weiter', async () => {
  const { discard, input, stream, tick } = setup()
  const line = vi.fn()
  const reading = input.lines({ line, end: () => {} })
  stream.write('x')
  await tick()
  reading.dispose()
  expect(line).not.toHaveBeenCalled()
  expect(await discard()).toBe('half-line')
})

it('nach einer ganzen Zeile ist auch unter Windows keine angefangen', async () => {
  const { discard, input, stream, tick } = setup('win32')
  const reading = input.lines({ line: () => reading.dispose(), end: () => {} })
  stream.write('nein\r\n')
  await tick()
  expect(await discard()).toBe('nothing')
})

it.each([
  ['win32', '\x1a\r\n', []],
  ['win32', '15m\x1a\r\n', ['15m\x1a']],
  ['linux', '\x1a\n', ['\x1a']]
] as const)(
  'Strg+Z am Anfang einer Zeile beendet nur unter Windows die Eingabe: %s, %j',
  async (system, typed, heard) => {
    const { discard, input, stream, tick } = setup(system)
    const lines: string[] = []
    const end = vi.fn()
    input.lines({ line: (text) => void lines.push(text), end })
    stream.write(typed)
    await tick()
    expect(lines).toEqual(heard)
    expect(end).toHaveBeenCalledTimes(heard.length ? 0 : 1)
    if (!heard.length) expect(await discard()).toBe('ended')
  }
)
