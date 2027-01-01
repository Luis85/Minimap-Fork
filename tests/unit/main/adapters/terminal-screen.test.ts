/** Tasten, Zeichnen und Zurückstellen am Terminal (remote-control/482). */
import { EventEmitter } from 'node:events'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { terminalMode } from '@src/main/adapters/terminal-mode'
import { keysOf, terminalScreen } from '@src/main/adapters/terminal-screen'
import type { ScreenLine, ScreenView } from '@src/main/ports/terminal-screen'
import { fakeTty } from '@tests/fakes/tty'

beforeEach(() => void vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }))
afterEach(() => void vi.useRealTimers())

function setup() {
  const { stdin, type } = fakeTty('linux')
  const raw = vi.spyOn(stdin, 'setRawMode')
  const written: string[] = []
  const stdout = Object.assign(new EventEmitter(), {
    rows: 3,
    columns: 20,
    write: (text: string) => written.push(text) > 0
  })
  const host = new EventEmitter()
  let lines: ScreenLine[] = [{ text: 'eins' }]
  const view = { render: vi.fn(() => lines), key: vi.fn<ScreenView['key']>(), end: vi.fn() }
  const open = terminalScreen(stdin, stdout as never, host, terminalMode(stdin, host)).open(view)
  return { stdin, type, raw, written, stdout, host, view, open, show: (next: ScreenLine[]) => void (lines = next) }
}

it('liest Pfeile, Seiten, Enter, Esc, Strg+C und Zeichen, auch mehrere auf einmal', () => {
  expect(keysOf('\u001B[A\u001BOB\u001B[5~\u001B[F\r\u001B\u0003wä')).toEqual([
    'up',
    'down',
    'page-up',
    'end',
    'enter',
    'back',
    'interrupt',
    { char: 'w' },
    { char: 'ä' }
  ])
  expect(keysOf('\u001B[20~\u0001')).toEqual([])
})

it('zeichnet auf dem zweiten Bildschirm, gebündelt und nur bei Änderung', () => {
  const { written, open, show, view } = setup()
  expect(written.join('')).toContain('\u001B[?1049h')
  expect(written.at(-1)).toBe('\u001B[Heins\u001B[K\u001B[J')
  show([{ text: 'zwei', tone: 'selected' }, { text: '' }, { text: '' }, { text: 'zu viel' }])
  for (let at = 0; at < 100; at++) open.changed()
  expect(view.render).toHaveBeenCalledTimes(1)
  vi.advanceTimersByTime(50)
  expect(view.render).toHaveBeenCalledTimes(2)
  expect(written.at(-1)).toContain('\u001B[7mzwei\u001B[0m')
  expect(written.at(-1)).not.toContain('zu viel')
  const count = written.length
  open.changed()
  vi.advanceTimersByTime(50)
  expect(written).toHaveLength(count)
})

it('zeichnet nach einer neuen Größe ganz neu', () => {
  const { stdout, written } = setup()
  const count = written.length
  stdout.emit('resize')
  vi.advanceTimersByTime(50)
  expect(written).toHaveLength(count + 1)
})

it('gibt Tasten weiter und stellt das Terminal beim Schließen genau einmal zurück', async () => {
  const { type, view, open, raw, written, host, stdout } = setup()
  type('w')
  await vi.waitFor(() => expect(view.key).toHaveBeenCalledWith({ char: 'w' }))
  open.dispose()
  open.dispose()
  await new Promise((resolve) => setImmediate(resolve))
  expect(raw.mock.calls).toEqual([[true], [false]])
  expect(written.filter((text) => text.includes('\u001B[?1049l'))).toHaveLength(1)
  expect(host.listenerCount('exit') + stdout.listenerCount('resize')).toBe(0)
})

it('stellt das Terminal auch zurück, wenn der Prozess unerwartet endet', () => {
  const { host, written } = setup()
  host.emit('exit')
  expect(written.at(-1)).toContain('\u001B[?1049l')
})
