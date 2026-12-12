import { PassThrough } from 'node:stream'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { devtools } from '../../../scripts/lib/devtools.mjs'

const own = 'ws://127.0.0.1:51312/devtools/browser/eigene'

function browser() {
  const stderr = new PassThrough()
  const app: { stderr: PassThrough; exitCode: number | null; signalCode: null } = {
    stderr,
    exitCode: null,
    signalCode: null
  }
  const { targets } = devtools(app)
  const request = vi.fn<typeof fetch>()
  vi.stubGlobal('fetch', request)
  stderr.end(`DevTools listening on ${own}\r\n`)
  return { app, targets, request }
}

describe('Fenster der gestarteten App (technik/198)', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('fragt nur den gemeldeten Port ab und gibt nur Seiten der eigenen Instanz zurück', async () => {
    const { targets, request } = browser()
    request.mockResolvedValueOnce(Response.json([{ type: 'worker' }, { type: 'page', id: 'a' }]))
    request.mockResolvedValueOnce(Response.json({ webSocketDebuggerUrl: own }))
    await expect(targets()).resolves.toEqual([{ type: 'page', id: 'a' }])
    expect(request.mock.calls).toEqual([['http://127.0.0.1:51312/json/list'], ['http://127.0.0.1:51312/json/version']])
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
})
