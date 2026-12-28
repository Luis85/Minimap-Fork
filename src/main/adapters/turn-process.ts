import { readFileSync } from 'node:fs'
import type { TurnProcess } from '../ports/session-file'
import { platform } from './platform'
import { processExited } from './process-exit'

/** Feld 22 aus proc_pid_stat(5). Der Name davor darf selbst Leerzeichen und Klammern enthalten. */
export function startTick(stat: string): string | undefined {
  const end = stat.lastIndexOf(') ')
  if (end < 0) return
  const ticks = stat.slice(end + 2).split(' ')[19]
  return ticks && /^\d+$/.test(ticks) ? ticks : undefined
}

/** Nur ein Startwert aus demselben Zeitmaß ist vergleichbar. Die Tickfolge beginnt bei jedem Boot neu. */
function startOf(pid: number): string | undefined {
  if (platform.id !== 'linux') return
  try {
    const boot = readFileSync('/proc/sys/kernel/random/boot_id', 'utf8').trim()
    const ticks = startTick(readFileSync(`/proc/${pid}/stat`, 'utf8'))
    if (ticks && boot) return boot + ':' + ticks
  } catch {
    // Fremde Prozesse sind auf manchen Systemen absichtlich unsichtbar.
  }
}

export function turnProcess(): TurnProcess {
  const own = startOf(process.pid)
  return {
    pid: process.pid,
    startedAt: performance.timeOrigin,
    startOf: (pid) => (pid === process.pid ? own : startOf(pid)),
    exited: processExited
  }
}
