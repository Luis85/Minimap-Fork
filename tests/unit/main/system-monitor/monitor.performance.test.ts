/**
 * Leistungsvertrag des Systemmonitors (systemmonitor/01, Spec Q28): zählt
 * Messungen mit falscher Uhr, misst nie Zeit. Gemessen wird nur mit Abo (Seite
 * sichtbar), dann alle 2 s; ohne Abo, nach `unwatch` und mit dem Ende des
 * Fensters keine einzige Messung.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createWindowScopes } from '@src/main/page/window-scope'
import { createSystemMonitor } from '@src/main/system-monitor'
import { monitor } from '@src/shared/contract/monitor'
import { fakePage } from '@tests/fakes/page'
import { fakeProcessMetrics } from '@tests/fakes/process-metrics'

const scopes = createWindowScopes(vi.fn())
const log = { error: vi.fn(), info: vi.fn() }

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  scopes.dispose()
  vi.useRealTimers()
})

function setUp() {
  const metrics = fakeProcessMetrics()
  const systemMonitor = createSystemMonitor({ metrics, scopeOf: scopes.scopeOf, log })
  return { metrics, systemMonitor }
}

describe('Leistungsvertrag: Messungen des Systemmonitors', () => {
  it('ohne Abo keine Messung, auch nach einer Minute', async () => {
    const { metrics } = setUp()
    await vi.advanceTimersByTimeAsync(60_000)
    expect(metrics.measured).toBe(0)
  })

  it('mit Abo sofort eine Messung, dann alle 2 s: 31 in der ersten Minute', async () => {
    const { metrics, systemMonitor } = setUp()
    const page = fakePage(1)
    systemMonitor.watch(page)
    await vi.advanceTimersByTimeAsync(0)
    expect(metrics.measured).toBe(1)
    expect(page.send).toHaveBeenCalledWith(monitor.snapshot.channel, { app: metrics.processes })
    await vi.advanceTimersByTimeAsync(60_000)
    expect(metrics.measured).toBe(31)
    expect(page.send).toHaveBeenCalledTimes(31)
  })

  it('ein zweites Abo desselben Fensters misst nicht doppelt', async () => {
    const { metrics, systemMonitor } = setUp()
    const page = fakePage(2)
    systemMonitor.watch(page)
    systemMonitor.watch(page)
    await vi.advanceTimersByTimeAsync(10_000)
    expect(metrics.measured).toBe(6)
  })

  it('nach dem Abmelden (Seite zu oder Fenster verborgen) keine Messung mehr', async () => {
    const { metrics, systemMonitor } = setUp()
    const page = fakePage(3)
    systemMonitor.watch(page)
    await vi.advanceTimersByTimeAsync(4_000)
    systemMonitor.unwatch(page)
    const before = metrics.measured
    await vi.advanceTimersByTimeAsync(60_000)
    expect(metrics.measured).toBe(before)
  })

  it('mit dem Ende des Fensters keine Messung mehr', async () => {
    const { metrics, systemMonitor } = setUp()
    const page = fakePage(4)
    systemMonitor.watch(page)
    await vi.advanceTimersByTimeAsync(0)
    scopes.endScopeOf(page)
    await vi.advanceTimersByTimeAsync(60_000)
    expect(metrics.measured).toBe(1)
  })

  it('nach dem Abmelden misst ein neues Abo wieder', async () => {
    const { metrics, systemMonitor } = setUp()
    const page = fakePage(5)
    systemMonitor.watch(page)
    await vi.advanceTimersByTimeAsync(0)
    systemMonitor.unwatch(page)
    systemMonitor.watch(page)
    await vi.advanceTimersByTimeAsync(2_000)
    // Eine beim ersten Abo, sofort und nach 2 s beim zweiten.
    expect(metrics.measured).toBe(3)
  })

  it('ein Fehler beim Messen geht ins Protokoll, danach wird weiter gemessen', async () => {
    const { metrics, systemMonitor } = setUp()
    const failing = vi.spyOn(metrics, 'appProcesses').mockImplementationOnce(() => {
      throw new Error('kaputt')
    })
    systemMonitor.watch(fakePage(6))
    await vi.advanceTimersByTimeAsync(2_000)
    expect(log.error).toHaveBeenCalledWith('Systemmonitor messen', expect.any(Error))
    expect(failing).toHaveBeenCalledTimes(2)
  })
})
