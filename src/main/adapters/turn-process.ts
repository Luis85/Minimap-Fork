import { readFileSync } from 'node:fs'
import type { TurnProcess } from '../ports/session-file'
import { platform } from './platform'
import { sessionEnding } from './node-pty/session-ending'
import { psProcesses, type ProcessTable } from './node-pty/process-tree'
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

function sameProcess(pid: number, stamp: string) {
  return pid > 1 && pid !== process.pid && !!stamp && startOf(pid) === stamp
}
function terminalGroup(rows: ProcessTable | undefined, pid: number) {
  const root = rows?.find((row) => row.pid === pid)
  return root?.pgid === pid && !['?', '??', '-'].includes(root.tty)
}

/** Nach einem Absturz muss es vor und nach der Momentaufnahme dieselbe Terminalgruppe sein. */
async function verifiedTerminal(pid: number, stamp: string) {
  if (!sameProcess(pid, stamp)) return
  const system = psProcesses()
  const rows = await system.snapshot()
  if (terminalGroup(rows, pid) && startOf(pid) === stamp) return { system, rows }
}

export function turnProcess(): TurnProcess {
  const own = startOf(process.pid)
  const pending = new Map<string, { ending: ReturnType<typeof sessionEnding>; watching: boolean }>()
  function terminalPending(pid: number, stamp: string) {
    const key = pid + ':' + stamp
    const handle = pending.get(key)
    if (!handle) return false
    const now = startOf(pid)
    if (!handle.watching && (processExited(pid) || (now !== undefined && now !== stamp))) {
      handle.watching = true
      void handle.ending.exited(() => pending.delete(key))
    }
    return true
  }
  return {
    pid: process.pid,
    startedAt: performance.timeOrigin,
    startOf: (pid) => (pid === process.pid ? own : startOf(pid)),
    exited: processExited,
    terminalPending,
    async stopTerminal(pid, stamp, force) {
      const key = pid + ':' + stamp
      const previous = pending.get(key)
      if (previous) {
        if (force) await previous.ending.force()
        return true
      }
      if (force) return false
      const target = await verifiedTerminal(pid, stamp)
      if (!target || pending.has(key)) return false
      const { system, rows } = target
      const valid = () => processExited(pid) || startOf(pid) === stamp
      const ending = sessionEnding(pid, system, rows, valid)
      pending.set(key, { ending, watching: false })
      return true
    }
  }
}
