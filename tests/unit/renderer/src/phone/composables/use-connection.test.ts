/** Ein beschäftigter Rechner ist nicht weg (remote-control/373). */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createConnection } from '@src/renderer/src/phone/composables/use-connection'

const late = () => Promise.reject(new DOMException('Zu spät', 'TimeoutError'))
let timeout: AbortSignal
let beat: () => void

beforeEach(() => {
  vi.useFakeTimers()
  timeout = AbortSignal.abort()
  vi.spyOn(AbortSignal, 'timeout').mockImplementation(() => timeout)
  vi.stubGlobal('fetch', (path: string) => {
    if (path === '/pair') return Promise.resolve(new Response('zugang'))
    if (!path.startsWith('/events')) return late()
    const body = new ReadableStream<Uint8Array>({
      start: (stream) => void (beat = () => stream.enqueue(new TextEncoder().encode(': heartbeat\n\n')))
    })
    return Promise.resolve(new Response(body))
  })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  localStorage.clear()
})

async function connected() {
  const connection = createConnection('/')
  await connection.pair('123456')
  void connection.follow('', new AbortController().signal, () => {})
  await vi.advanceTimersByTimeAsync(0)
  beat()
  await vi.advanceTimersByTimeAsync(0)
  return connection
}

it('wartet weiter, solange der Strom lebt, statt die Verbindung für verloren zu halten', async () => {
  const connection = await connected()
  expect(await connection.send('/chat/a')).toEqual({ status: 202, text: '' })
  await vi.advanceTimersByTimeAsync(10_000)
  expect(connection.online.value).toBe(true)
  expect(connection.cut.value).toBe(false)
})

it('hält sie für verloren, wenn auch der Strom schweigt', async () => {
  const connection = await connected()
  await vi.advanceTimersByTimeAsync(12_000)
  expect(await connection.send('/chat/a')).toMatchObject({ reason: 'offline' })
  await vi.advanceTimersByTimeAsync(3_000)
  expect(connection.online.value).toBe(false)
})

it('lässt bei einem Auftrag offen, ob er ankam', async () => {
  const connection = await connected()
  expect(await connection.send('/action', {})).toMatchObject({ reason: 'offline' })
  // Eine einzelne geschlossene Verbindung ist noch kein Abriss (remote-control/380).
  expect(connection.online.value).toBe(true)
  await vi.advanceTimersByTimeAsync(3_000)
  expect(connection.online.value).toBe(false)
})

it('hält sie sofort für gestört, wenn die Anfrage abreißt statt zu spät zu kommen', async () => {
  const connection = await connected()
  timeout = new AbortController().signal
  expect(await connection.send('/chat/a')).toEqual({ reason: 'offline' })
  expect(connection.cut.value).toBe(true)
})
