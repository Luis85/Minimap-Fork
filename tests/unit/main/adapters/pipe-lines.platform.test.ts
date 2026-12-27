/**
 * Zeilen über eine lokale Pipe (`src/main/adapters/pipe-lines.ts`): Antworten in der Reihenfolge der Anfragen, eine
 * Zeile ohne JSON kommt als `undefined` an, eine zu lange Zeile beendet die Verbindung, `close` räumt auf.
 */
import { existsSync } from 'node:fs'
import { connect, Socket } from 'node:net'
import { dirname } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { listenForLines, reserveLineAddress } from '@src/main/adapters/pipe-lines'

const system = process.platform === 'win32' ? 'win32' : process.platform
const names = { system, pipeName: 'minimap-test-lines', folderPrefix: 'mm-lines', socketName: 'l.sock' }
const closers: (() => void)[] = []

afterEach(() => {
  for (const close of closers.splice(0)) close()
})

async function open(receive: (message: unknown) => unknown, maxLine = 1_000, ordered = true) {
  const listening = await listenForLines({
    system,
    pipeName: 'minimap-test-lines',
    folderPrefix: 'mm-lines',
    socketName: 'l.sock',
    maxLine,
    ordered,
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

  it('schreibt je Element eines Stroms eine Zeile und zieht das nächste erst, wenn der Leser Platz macht (agenten-zugriff/38)', async () => {
    let pulled = 0
    let left = false
    const pad = 'x'.repeat(64 * 1024)
    async function* endless() {
      try {
        for (;;) yield { n: ++pulled, pad }
      } finally {
        left = true
      }
    }
    const pipe = await open(() => endless())
    const socket = await client(pipe.address)
    socket.pause()
    socket.write('"los"\n')
    // Der Leser liest nicht: Der Strom bleibt stehen, sobald die Puffer des Systems voll sind.
    let before = -1
    await vi.waitFor(
      () => {
        const now = pulled
        const still = now > 0 && now === before
        before = now
        expect(still).toBe(true)
      },
      { interval: 100, timeout: 5_000 }
    )
    expect(pulled).toBeLessThan(1_000)
    const stopped = pulled
    let text = ''
    socket.on('data', (chunk: string) => {
      if (!text.includes('\n')) text += chunk
    })
    socket.resume()
    await vi.waitFor(() => expect(text).toContain('\n'))
    expect(JSON.parse(text.slice(0, text.indexOf('\n')))).toEqual({ n: 1, pad })
    await vi.waitFor(() => expect(pulled).toBeGreaterThan(stopped))
    socket.destroy()
    await vi.waitFor(() => expect(left).toBe(true))
  })

  it('viele Ströme einer Verbindung, die nicht liest, stauen zusammen höchstens eine Zeile über den Platz hinaus (STROM-4)', async () => {
    const pad = 'x'.repeat(64 * 1024)
    async function* endless(name: unknown) {
      for (let n = 1; ; n += 1) yield { name, n, pad }
    }
    let queued = 0
    const original = Reflect.get(Socket.prototype, 'write')
    const write = vi.spyOn(Socket.prototype, 'write').mockImplementation(function (this: Socket, ...args: unknown[]) {
      const more = Reflect.apply(original, this, args)
      queued = Math.max(queued, this.writableLength)
      return more
    })
    try {
      const pipe = await open((name) => endless(name), 1_000, false)
      const socket = await client(pipe.address)
      socket.pause()
      const names = Array.from({ length: 50 }, (_, index) => index)
      socket.write(names.map((name) => `${name}\n`).join(''))
      await vi.waitFor(() => expect(queued).toBeGreaterThan(pad.length), { timeout: 5_000 })
      await new Promise((resolve) => setTimeout(resolve, 200))
      expect(queued).toBeLessThan(3 * pad.length)
      // Liest er wieder, kommt jeder Strom an die Reihe, und keiner verliert eine Zeile.
      const last = new Map<number, number>()
      let text = ''
      socket.on('data', (chunk: string) => {
        text += chunk
        const whole = text.split('\n')
        text = whole.pop() ?? ''
        for (const line of whole) {
          const { name, n } = JSON.parse(line) as { name: number; n: number }
          expect(n).toBe((last.get(name) ?? 0) + 1)
          last.set(name, n)
        }
      })
      socket.resume()
      await vi.waitFor(() => expect(names.filter((name) => (last.get(name) ?? 0) < 3)).toEqual([]), { timeout: 10_000 })
      socket.destroy()
    } finally {
      write.mockRestore()
    }
  })

  it('endet ein Strom, während seine Zeile auf Platz wartet, kommt nur noch sein Ende an (STROM-5)', async () => {
    const pad = 'x'.repeat(64 * 1024)
    let revoked = false
    let waiting = 0
    function revocable(name: unknown) {
      let told = false
      async function* elements(): AsyncGenerator<object> {
        for (let n = 1; ; n += 1) {
          if (revoked) {
            told = true
            return yield { name, end: true }
          }
          waiting += 1
          yield { name, n, pad }
        }
      }
      return { [Symbol.asyncIterator]: elements, holds: () => !revoked || told }
    }
    const pipe = await open(revocable, 1_000, false)
    const socket = await client(pipe.address)
    socket.pause()
    const written: string[] = []
    const original = Reflect.get(Socket.prototype, 'write')
    const write = vi.spyOn(Socket.prototype, 'write').mockImplementation(function (this: Socket, ...args: unknown[]) {
      if (revoked) written.push(String(args[0]))
      return Reflect.apply(original, this, args)
    })
    try {
      const count = 20
      socket.write(Array.from({ length: count }, (_, name) => `${name}\n`).join(''))
      // Jeder Strom hält eine abgeholte Zeile, für die kein Platz ist.
      let before = 0
      await vi.waitFor(
        () => {
          const still = waiting >= count && waiting === before
          before = waiting
          expect(still).toBe(true)
        },
        { interval: 100, timeout: 5_000 }
      )
      revoked = true
      socket.resume()
      await vi.waitFor(() => expect(written).toHaveLength(count), { timeout: 5_000 })
      expect(written.filter((line) => !line.includes('"end":true'))).toEqual([])
    } finally {
      write.mockRestore()
    }
  })

  it('mit secure beantwortet die Pipe erst, wenn die Zugriffsliste steht (agenten-zugriff/16.4)', async () => {
    let secured!: (ok: boolean) => void
    const seen: unknown[] = []
    const at = reserveLineAddress(names)
    const listening = listenForLines({
      ...names,
      maxLine: 1_000,
      at,
      secure: () => new Promise<boolean>((done) => (secured = done)),
      accept: () => ({ receive: (message) => seen.push(message) })
    })
    await vi.waitFor(() => expect(secured).toBeDefined())
    const socket = await client(at.address)
    const answers = lines(socket, 1)
    socket.write('"früh"\n')
    await new Promise((resolve) => setTimeout(resolve, 30))
    expect(seen).toEqual([])
    secured(true)
    const pipe = await listening
    if (!pipe) throw new Error('Pipe nicht offen')
    closers.push(pipe.close)
    expect(await answers).toEqual(['1'])
    expect(seen).toEqual(['früh'])
  })

  it('scheitert secure, ist die Pipe zu, und keine Zeile kommt an', async () => {
    const seen: unknown[] = []
    const at = reserveLineAddress(names)
    const listening = await listenForLines({
      ...names,
      maxLine: 1_000,
      at,
      secure: async () => false,
      accept: () => ({ receive: (message) => seen.push(message) })
    })
    expect(listening).toBeUndefined()
    const refused = await new Promise((done) => {
      const socket = connect(at.address)
      socket.on('error', () => done(true))
      socket.on('connect', () => {
        socket.write('"spät"\n')
        socket.on('close', () => done(false))
      })
    })
    expect(refused).toBe(true)
    expect(seen).toEqual([])
  })

  it('eine stille Verbindung während secure endet geschlossen, ohne verworfenes Versprechen', async () => {
    const rejections: unknown[] = []
    const record = (reason: unknown) => rejections.push(reason)
    process.on('unhandledRejection', record)
    try {
      const at = reserveLineAddress(names)
      let silent: Socket | undefined
      const listening = await listenForLines({
        ...names,
        maxLine: 1_000,
        at,
        secure: async (address) => {
          silent = await client(address)
          // Die Pipe soll die Verbindung angenommen haben, bevor `secure` scheitert.
          await new Promise((resolve) => setTimeout(resolve, 50))
          return false
        },
        accept: () => ({ receive: (message) => message })
      })
      expect(listening).toBeUndefined()
      await vi.waitFor(() => expect(silent?.destroyed || silent?.readableEnded).toBe(true))
      await new Promise((resolve) => setTimeout(resolve, 20))
      expect(rejections).toEqual([])
    } finally {
      process.off('unhandledRejection', record)
    }
  })

  it.skipIf(system === 'win32')('close löscht den eigenen Ordner des Sockets', async () => {
    const pipe = await open((message) => message)
    expect(existsSync(dirname(pipe.address))).toBe(true)
    pipe.close()
    await expect.poll(() => existsSync(dirname(pipe.address))).toBe(false)
  })
})
