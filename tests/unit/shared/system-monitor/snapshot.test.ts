import { describe, expect, it } from 'vitest'
import { appProcessOrder, monitorTotal, type AppProcess } from '@src/shared/system-monitor/snapshot'

const process = (pid: number, kind: AppProcess['kind'], cpuPercent = 0, memoryBytes = 0): AppProcess => ({
  pid,
  kind,
  cpuPercent,
  memoryBytes
})

describe('Systemmonitor: Stand', () => {
  it('zählt CPU und Speicher aller Prozesse zusammen', () => {
    expect(monitorTotal([process(1, 'main', 1.5, 100), process(2, 'window', 2.25, 50)])).toEqual({
      cpuPercent: 3.75,
      memoryBytes: 150
    })
  })

  it('ohne Prozesse ist die Summe null', () => {
    expect(monitorTotal([])).toEqual({ cpuPercent: 0, memoryBytes: 0 })
  })

  it('ordnet nach Art (Hauptprozess, Fenster, GPU, Hilfsprozess, Worker), dann nach PID, nie nach Last', () => {
    const sorted = appProcessOrder([
      process(9, 'worker', 50),
      process(4, 'window', 1),
      process(3, 'window', 90),
      process(7, 'gpu'),
      process(1, 'main'),
      process(5, 'helper')
    ])
    expect(sorted.map(({ pid }) => pid)).toEqual([1, 3, 4, 7, 5, 9])
  })
})
