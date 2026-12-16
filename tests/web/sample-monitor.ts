/**
 * Der Systemmonitor in `npm run dev:web` (systemmonitor/01): Ohne Hauptprozess
 * kommen die Beispielprozesse aus dem Ersatz des Ports (`tests/fakes/process-metrics.ts`),
 * mit Abo alle 2 s, die CPU leicht schwankend, damit die Linie etwas zeigt.
 */
import { contract } from '../../src/shared/contract'
import type { AppProcess } from '../../src/shared/system-monitor/snapshot'
import { sampleAppProcesses } from '../fakes/process-metrics'
import type { FakeTransport } from '../support/fake-transport'

const MB = 1024 * 1024

/** Dazu ein Hilfsprozess und zwei Dienste von Chromium, wie unter Windows. */
const processes = (): AppProcess[] => [
  ...sampleAppProcesses(),
  { pid: 103, kind: 'helper', cpuPercent: 0.2, memoryBytes: 40 * MB, label: 'Node Utility Process' },
  { pid: 104, kind: 'worker', cpuPercent: 0.1, memoryBytes: 30 * MB, label: 'Network Service' },
  { pid: 105, kind: 'worker', cpuPercent: 0, memoryBytes: 12 * MB, label: 'Storage Service' }
]

export function sampleMonitor({ answer, emit }: FakeTransport): void {
  const { monitor } = contract
  let timer: ReturnType<typeof setInterval> | undefined
  let tick = 0
  const send = (): void => {
    tick++
    const app = processes().map((process, index) => ({
      ...process,
      cpuPercent: Math.max(0, process.cpuPercent + Math.sin(tick / 3 + index) * (index === 1 ? 3 : 0.5))
    }))
    emit(monitor.snapshot, { app })
  }
  answer(monitor.watch, () => {
    clearInterval(timer)
    setTimeout(send, 0)
    timer = setInterval(send, 2_000)
  })
  answer(monitor.unwatch, () => {
    clearInterval(timer)
    timer = undefined
  })
}
