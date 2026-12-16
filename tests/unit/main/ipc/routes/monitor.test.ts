import { describe, expect, it, vi } from 'vitest'
import { routeMonitor } from '@src/main/ipc/routes/monitor'
import type { Page } from '@src/main/ports/page'
import { monitor } from '@src/shared/contract/monitor'
import { routeHarness } from '@tests/support/route-harness'

const window = { id: 1 } as Page

function harness() {
  const systemMonitor = { watch: vi.fn(), unwatch: vi.fn() }
  const route = routeHarness<Page>((router) => routeMonitor(router, systemMonitor))
  return { systemMonitor, route }
}

describe('Vertrag des Systemmonitors für das Fenster', () => {
  it('„watch“ beginnt das Abo des Fensters, das fragt', async () => {
    const { systemMonitor, route } = harness()
    await route.call(monitor.watch, undefined, window)
    expect(systemMonitor.watch).toHaveBeenCalledWith(window)
  })

  it('„unwatch“ beendet es', () => {
    const { systemMonitor, route } = harness()
    route.send(monitor.unwatch, undefined, window)
    expect(systemMonitor.unwatch).toHaveBeenCalledWith(window)
  })
})
