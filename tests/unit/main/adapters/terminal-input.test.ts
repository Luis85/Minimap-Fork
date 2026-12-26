/** Die Eingabe am Terminal (agenten-zugriff/46) mit einem Strom statt eines Terminals; das echte prüft das E2E. */
import { PassThrough } from 'node:stream'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { terminalInput } from '@src/main/adapters/terminal-input'

beforeEach(() => void vi.useFakeTimers({ toFake: ['setTimeout'] }))
afterEach(() => void vi.useRealTimers())

function setup() {
  const modes: boolean[] = []
  const stream = new PassThrough()
  const stdin = Object.assign(stream, { setRawMode: (raw: boolean) => (modes.push(raw), stream) })
  const input = terminalInput(stdin as unknown as Parameters<typeof terminalInput>[0])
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
  expect(modes).toEqual([true, false])
  const lines: string[] = []
  input.lines({ line: (text) => void lines.push(text), end: () => {} })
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
