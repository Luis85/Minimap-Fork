/**
 * Zeilen über eine lokale Pipe (`src/main/adapters/pipe-lines.ts`): Antworten in der Reihenfolge der Anfragen, eine
 * Zeile ohne JSON kommt als `undefined` an, eine zu lange Zeile beendet die Verbindung, `close` räumt auf.
 */
import { existsSync } from 'node:fs'
import { connect, type Socket } from 'node:net'
import { dirname } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { listenForLines } from '@src/main/adapters/pipe-lines'

const system = process.platform === 'win32' ? 'win32' : process.platform
const closers: (() => void)[] = []

afterEach(() => {
  for (const close of closers.splice(0)) close()
})

async function open(receive: (message: unknown) => unknown, maxLine = 1_000) {
  const listening = await listenForLines({
    system,
    pipeName: 'minimap-test-lines',
    folderPrefix: 'mm-lines',
    socketName: 'l.sock',
    maxLine,
    accept: () => ({ receive })
  })
  if (!listening) throw new Error('Pipe nicht offen')
  closers.push(listening.close)
  return listening
}

function client(address: string): Promise<Socket> {
  return new Promise((done) => {
    const socket = connect(address, () => done(socket))
    socket.setEncoding('utf8')
    closers.push(() => socket.destroy())
  })
}

function lines(socket: Socket, count: number): Promise<string[]> {
  let text = ''
  return new Promise((done) => {
    socket.on('data', (chunk: string) => {
      text += chunk
      const got = text.split('\n').filter(Boolean)
      if (got.length >= count) done(got)
    })
  })
}

describe('listenForLines', () => {
  it('beantwortet jede Zeile als Zeile, in der Reihenfolge der Anfragen, auch wenn eine länger braucht', async () => {
    const pipe = await open(async (message) => {
      if (message === 'langsam') await new Promise((resolve) => setTimeout(resolve, 30))
      return { echo: message }
    })
    const socket = await client(pipe.address)
    const answers = lines(socket, 3)
    socket.write('"langsam"\nkein json\n"schnell"\n')
    expect((await answers).map((line) => JSON.parse(line) as unknown)).toEqual([
      { echo: 'langsam' },
      {},
      { echo: 'schnell' }
    ])
  })

  it('eine Zeile über der Grenze beendet die Verbindung', async () => {
    const pipe = await open((message) => message, 16)
    const socket = await client(pipe.address)
    const closed = new Promise((done) => socket.on('close', done))
    socket.write(`"${'x'.repeat(40)}"\n`)
    await closed
    expect(socket.destroyed).toBe(true)
  })

  it.skipIf(system === 'win32')('close löscht den eigenen Ordner des Sockets', async () => {
    const pipe = await open((message) => message)
    expect(existsSync(dirname(pipe.address))).toBe(true)
    pipe.close()
    await expect.poll(() => existsSync(dirname(pipe.address))).toBe(false)
  })
})
