/** Eine direkte Session kann Kinder in anderen Prozessgruppen halten. Bis zu deren Ende
 * bleibt das Handle erreichbar. Ein späteres Force gilt nur noch den beobachteten Gruppen. */
import { killTargets, type UnixProcesses, type ProcessTable } from './process-tree'

export function sessionEnding(
  root: number,
  system: UnixProcesses,
  initial?: ProcessTable,
  valid: () => boolean = () => true
) {
  let remaining: ReadonlySet<number> | undefined
  let stopped = false
  const started = (initial ? Promise.resolve(initial) : system.snapshot()).then((rows) => {
    if (!rows || stopped || !valid()) return false
    const targets = killTargets(rows, root, 'session', system.self)
    remaining = new Set(targets.groups)
    system.kill(targets, 'SIGHUP')
    return remaining.size > 0
  })
  function present(rows: ProcessTable) {
    return [...(remaining ?? [])].filter((group) => rows.some((row) => row.pgid === group))
  }
  async function force() {
    await started
    const rows = await system.snapshot()
    if (!rows || !valid()) return false
    const targets = stopped ? { groups: present(rows), pids: [] } : killTargets(rows, root, 'session', system.self)
    remaining = new Set(targets.groups)
    system.kill(targets)
    return remaining.size > 0
  }
  async function exited(done: () => void) {
    stopped = true
    await started
    // Nach dem Ende der Wurzel nur die noch lebenden Gruppen weiter beobachten.
    while (remaining?.size) {
      const rows = await system.snapshot()
      if (rows) remaining = new Set(present(rows))
      if (remaining?.size) await new Promise((resolve) => setTimeout(resolve, 300))
    }
    done()
  }
  return { started, force, exited }
}
