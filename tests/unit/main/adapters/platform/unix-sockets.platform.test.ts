/** Lebt ein Socket, lebt die Anzeige (agenten-zugriff/33)? Gelesen aus der Tabelle des Kernels, ohne Verbindung. */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createServer, connect } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { listeningSockets, seesDisplay, socketListens } from '@src/main/adapters/platform/unix-sockets'

it('liest nur lauschende Sockets, auch mit Leerzeichen im Pfad', () => {
  const table = [
    'Num       RefCount Protocol Flags    Type St Inode Path',
    '0000000000000000: 00000002 00000000 00010000 0001 01 21450 @/tmp/.X11-unix/X99',
    '0000000000000000: 00000003 00000000 00000000 0001 03   300 /tmp/verbunden.sock',
    '0000000000000000: 00000002 00000000 00010000 0001 01     7 /tmp/mein Ordner/door.sock',
    '0000000000000000: 00000003 00000000 00000000 0001 03 21451',
    'kaputt'
  ].join('\n')
  expect(listeningSockets(table)).toEqual(new Set(['@/tmp/.X11-unix/X99', '/tmp/mein Ordner/door.sock']))
})

it.each([
  [{}, false],
  [{ DISPLAY: '', WAYLAND_DISPLAY: '' }, false],
  [{ DISPLAY: ':77' }, false],
  [{ DISPLAY: ':1.0' }, true],
  [{ DISPLAY: 'unix:2' }, true],
  [{ DISPLAY: 'localhost:10.0' }, true],
  [{ WAYLAND_DISPLAY: 'wayland-0', XDG_RUNTIME_DIR: '/run/user/1000' }, true],
  [{ WAYLAND_DISPLAY: '/run/user/1000/wayland-0' }, true],
  [{ WAYLAND_DISPLAY: 'wayland-1', XDG_RUNTIME_DIR: '/run/user/1000' }, false]
] as const)('%o: Anzeige %s', (env, sees) => {
  const live = ['@/tmp/.X11-unix/X1', '/tmp/.X11-unix/X2', '/run/user/1000/wayland-0']
  expect(seesDisplay(env, (path) => live.includes(path))).toBe(sees)
})

it('ein Socket lebt, solange jemand lauscht; seine Datei allein genügt nicht', async ({ skip }) => {
  skip(process.platform !== 'linux', 'nur unter Linux: Nur dort gibt es die Tabelle des Kernels')
  const folder = mkdtempSync(join(tmpdir(), 'unix-sockets-'))
  const path = join(folder, 'door.sock')
  try {
    writeFileSync(path, '')
    expect(socketListens(path)).toBe(false)
    rmSync(path)
    const server = createServer()
    await new Promise<void>((done) => server.listen(path, done))
    expect(socketListens(path)).toBe(true)
    const client = connect(path)
    await new Promise((done) => client.once('connect', done))
    client.destroy()
    await new Promise((done) => server.close(done))
    expect(socketListens(path)).toBe(false)
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
})
