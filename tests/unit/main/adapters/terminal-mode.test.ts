/** Wann das Terminal zwischen Tasten und Zeilen umschaltet (remote-control/517). */
import { EventEmitter } from 'node:events'
import { expect, it, vi } from 'vitest'
import { terminalMode } from '@src/main/adapters/terminal-mode'

const later = () => new Promise((resolve) => setImmediate(resolve))

function setup() {
  const setRawMode = vi.fn()
  const host = new EventEmitter()
  return { mode: terminalMode({ setRawMode }, host), host, calls: () => setRawMode.mock.calls.flat() }
}

it('bleibt bei Tasten, wenn gleich der Nächste welche liest, und schaltet dann einmal zurück', async () => {
  const { mode, calls } = setup()
  mode.keys()
  mode.release()
  mode.keys()
  await later()
  expect(calls()).toEqual([true])
  mode.release()
  mode.lines()
  expect(calls()).toEqual([true, false])
  await later()
  expect(calls()).toEqual([true, false])
})

it('schaltet von selbst zurück, wenn niemand mehr liest', async () => {
  const { mode, calls, host } = setup()
  mode.keys()
  mode.release()
  mode.release()
  await later()
  expect(calls()).toEqual([true, false])
  expect(host.listenerCount('exit')).toBe(0)
})

it.each([true, false])('endet der Prozess vorher, bekommt die Shell Zeilen zurück; schon frei: %s', (released) => {
  const { mode, calls, host } = setup()
  mode.keys()
  if (released) mode.release()
  host.emit('exit')
  expect(calls()).toEqual([true, false])
})
