/**
 * Der Erweiterungs-Host im Zusammenbau (erweiterungen/12): Neustart mit oder ohne Erweiterungen erst als Schritt beim
 * Beenden (Q23), Verbindungen erst nach `start`, und ohne Adapter startet keiner.
 */
import { describe, expect, it, vi } from 'vitest'
import { extensionHostParts, type ExtensionHostAppParts } from '@src/main/app/extension-host-parts'
import type { AppRouter } from '@src/main/ipc/sender'

function built(withParts = true) {
  const serve = vi.fn(() => ({ dispose: vi.fn() }))
  const start = vi.fn(() => ({ dispose: vi.fn(), onExit: vi.fn() }))
  const relaunch = vi.fn()
  const quit = vi.fn()
  const parts: ExtensionHostAppParts = {
    ipc: { start, onConnection: vi.fn() } as unknown as ExtensionHostAppParts['ipc'],
    safeMode: false,
    relaunch
  }
  const main = { key: 'zaehler', id: 'zaehler', manifest: {} as never, code: '' }
  const made = extensionHostParts({
    parts: withParts ? parts : undefined,
    router: { serve } as unknown as AppRouter,
    appFiles: { info: () => ({ version: '0.1.0' }) as never },
    platform: { id: 'linux' },
    language: { chosenLanguage: () => 'de' },
    scopes: { endScopeOf: vi.fn() },
    userExtensions: { list: vi.fn(async () => []), mainParts: vi.fn(async () => [main]) },
    settings: { get: () => [] as never, onSet: () => () => {} },
    broadcast: vi.fn(),
    log: { error: vi.fn(), info: vi.fn() },
    quit
  })
  return { made, serve, start, relaunch, quit }
}

describe('Erweiterungs-Host im Zusammenbau (erweiterungen/12)', () => {
  it('nimmt Verbindungen erst nach start an, mit demselben Build, und startet den Host', async () => {
    const { made, serve, start } = built()
    expect(serve).not.toHaveBeenCalled()
    made.start()
    expect(serve).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ build: '0.1.0' }))
    await vi.waitFor(() => expect(start).toHaveBeenCalledWith('0.1.0'))
  })

  it('neu starten heißt beenden über den Ablauf; der neue Start kommt erst als Schritt beim Beenden', async () => {
    const { made, relaunch, quit } = built()
    await made.shutdown()
    expect(relaunch).not.toHaveBeenCalled()
    made.host.restart(true)
    expect(quit).toHaveBeenCalledTimes(1)
    expect(relaunch).not.toHaveBeenCalled()
    await made.shutdown()
    expect(relaunch).toHaveBeenCalledWith(true)
  })

  it('ohne Adapter startet nie ein Host', async () => {
    const { made, serve, start } = built(false)
    made.start()
    await made.host.refresh()
    expect(serve).not.toHaveBeenCalled()
    expect(start).not.toHaveBeenCalled()
  })
})
