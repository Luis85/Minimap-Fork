/**
 * Die Route des MCP-Endpunkts (mcp-server/03): Zustand lesen, Start und Stopp, „Token erneuern“ und der Hinweis beim
 * Start, auf dem echten Router gegen den Vertrag.
 */
import { describe, expect, it, vi } from 'vitest'
import { mcpEndpoint as contract } from '@src/shared/contract/mcp-endpoint'
import { createMcpEndpoint } from '@src/main/mcp-endpoint'
import { routeMcpEndpoint } from '@src/main/ipc/routes/mcp-endpoint'
import { routeHarness } from '@tests/support/route-harness'
import { fakePage } from '@tests/fakes/connection'
import { fakeMcpHttpHost, memoryTokenFile } from '@tests/fakes/mcp-endpoint'

function setup(autoStart = false) {
  const http = fakeMcpHttpHost()
  const endpoint = createMcpEndpoint({
    http,
    tokenFile: memoryTokenFile(),
    log: { info: vi.fn(), error: vi.fn() },
    port: () => 47615,
    autoStart: () => autoStart
  })
  const route = routeHarness((router) => routeMcpEndpoint(router, endpoint))
  return { http, endpoint, route, page: fakePage(1) }
}

describe('Route des MCP-Endpunkts', () => {
  it('liest den Zustand ab Werk als aus', async () => {
    const { route, page } = setup()
    expect(await route.call(contract.state, undefined, page)).toEqual({ state: 'off' })
  })

  it('startet und stoppt; der Zustand ist danach lesbar', async () => {
    const { route, page } = setup()
    expect(await route.call(contract.start, undefined, page)).toEqual({ state: 'running', port: 47615 })
    expect(await route.call(contract.state, undefined, page)).toEqual({ state: 'running', port: 47615 })
    expect(await route.call(contract.stop, undefined, page)).toEqual({ state: 'stopped' })
  })

  it('erneuert den Token', async () => {
    const { route, page } = setup()
    expect(await route.call(contract.renewToken, undefined, page)).toEqual({ ok: true })
  })

  it('gibt den Hinweis beim Start einmal, dem ersten Fenster, das fragt', async () => {
    const { route, page, http, endpoint } = setup(true)
    http.failNext('port-in-use')
    await endpoint.startWithApp()
    expect(await route.call(contract.startupHint, undefined, page)).toEqual({ port: 47615 })
    expect(await route.call(contract.startupHint, undefined, fakePage(2))).toBeNull()
  })
})
