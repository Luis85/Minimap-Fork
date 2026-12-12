import { PassThrough } from 'node:stream'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { devtools } from '../../../scripts/lib/devtools.mjs'

const own = 'ws://127.0.0.1:51312/devtools/browser/eigene'
const tab = { type: 'page', id: 'a', webSocketDebuggerUrl: 'ws://127.0.0.1:51312/devtools/page/a' }

function browser() {
  const stderr = new PassThrough()
  const app: { stderr: PassThrough; exitCode: number | null; signalCode: null } = {
    stderr,
    exitCode: null,
    signalCode: null
  }
  const { targets, page, connect } = devtools(app)
  const request = vi.fn<typeof fetch>()
  vi.stubGlobal('fetch', request)
  stderr.end(`DevTools listening on ${own}\r\n`)
  return { app, targets, request, page, connect }
}

function fakeSocket(opens: boolean) {
  const close = vi.fn()
  class Socket {
    static OPEN = 1
    readyState = Socket.OPEN
    onopen?: () => void
    close = close

    constructor() {
      if (opens) queueMicrotask(() => this.onopen?.())
    }
  }
  vi.stubGlobal('WebSocket', Socket)
  return close
}

describe('Fenster der gestarteten App (technik/198)', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('fragt nur den gemeldeten Port ab und gibt nur Seiten der eigenen Instanz zurück', async () => {
    const { targets, request } = browser()
    request.mockResolvedValueOnce(Response.json([{ type: 'worker' }, { type: 'page', id: 'a' }]))
    request.mockResolvedValueOnce(Response.json({ webSocketDebuggerUrl: own }))
    await expect(targets()).resolves.toEqual([{ type: 'page', id: 'a' }])
    expect(request.mock.calls.map(([url]) => url)).toEqual([
      'http://127.0.0.1:51312/json/list',
      'http://127.0.0.1:51312/json/version'
    ])
  })

  it('verwirft die Fenster, wenn der Port nach dem Lesen einer anderen Instanz gehört', async () => {
    const { targets, request } = browser()
    request.mockResolvedValueOnce(Response.json([{ type: 'page' }]))
    request.mockResolvedValueOnce(
      Response.json({ webSocketDebuggerUrl: 'ws://127.0.0.1:51312/devtools/browser/fremde' })
    )
    await expect(targets()).rejects.toThrow('DevTools-Port gehört nicht mehr zur gestarteten App')
  })

  it('verwirft die letzte Antwort einer beendeten App und fragt deren Port nicht erneut ab', async () => {
    const { app, targets, request } = browser()
    request.mockResolvedValueOnce(Response.json([{ type: 'page' }]))
    request.mockImplementationOnce(async () => {
      app.exitCode = 0
      return Response.json({ webSocketDebuggerUrl: own })
    })
    await expect(targets()).rejects.toThrow('DevTools-Port gehört nicht mehr zur gestarteten App')
    await expect(targets()).rejects.toThrow('App ist nicht erreichbar')
    expect(request).toHaveBeenCalledTimes(2)
  })

  it('bricht eine hängende Versionsabfrage am Ende der gemeinsamen Startfrist ab', async () => {
    vi.useFakeTimers()
    const { request, page } = browser()
    const aborted = vi.fn()
    request.mockImplementationOnce(() => new Promise((done) => setTimeout(() => done(Response.json([tab])), 24_000)))
    request.mockImplementationOnce(
      (_url, options) =>
        new Promise((_done, broke) => {
          options?.signal?.addEventListener('abort', () => {
            aborted()
            broke(options.signal?.reason)
          })
        })
    )
    const result = expect(page(() => true)).rejects.toThrow('Kein Fenster')
    await vi.advanceTimersByTimeAsync(29_999)
    expect(aborted).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    await result
    expect(aborted).toHaveBeenCalledOnce()
  })

  it('schließt einen hängenden WebSocket nach dem Rest der Startfrist', async () => {
    vi.useFakeTimers()
    const { request, page } = browser()
    const close = fakeSocket(false)
    request.mockResolvedValueOnce(Response.json([tab]))
    request.mockImplementationOnce(
      () => new Promise((done) => setTimeout(() => done(Response.json({ webSocketDebuggerUrl: own })), 28_000))
    )
    const result = expect(page(() => true)).rejects.toThrow('DevTools-Frist')
    await vi.advanceTimersByTimeAsync(29_999)
    expect(close).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    await result
    expect(close).toHaveBeenCalledOnce()
  })

  it('schließt die Verbindung ohne Seitenzugriff, wenn der Port während des Öffnens wechselt', async () => {
    const { request, page } = browser()
    const close = fakeSocket(true)
    request.mockResolvedValueOnce(Response.json([tab]))
    request.mockResolvedValueOnce(Response.json({ webSocketDebuggerUrl: own }))
    request.mockResolvedValueOnce(Response.json({ webSocketDebuggerUrl: own + '-fremde' }))
    await expect(page(() => true)).rejects.toThrow('DevTools-Port gehört nicht mehr zur gestarteten App')
    expect(close).toHaveBeenCalledOnce()
  })

  it('öffnet keinen WebSocket an einem fremden Port', async () => {
    const { connect } = browser()
    const socket = vi.fn()
    vi.stubGlobal('WebSocket', socket)
    await expect(connect({ ...tab, webSocketDebuggerUrl: 'ws://127.0.0.1:51313/devtools/page/a' })).rejects.toThrow(
      'Fenster gehört nicht'
    )
    expect(socket).not.toHaveBeenCalled()
  })

  it('verwendet die einmal geprüfte offene Verbindung zur selben Seite erneut', async () => {
    const { request, connect } = browser()
    const close = fakeSocket(true)
    request.mockResolvedValueOnce(Response.json({ webSocketDebuggerUrl: own }))
    const view = await connect(tab)
    expect(await connect(tab)).toBe(view)
    expect(request).toHaveBeenCalledOnce()
    expect(close).not.toHaveBeenCalled()
  })
})
