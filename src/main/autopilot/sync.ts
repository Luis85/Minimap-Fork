import type { AutopilotConfig } from '../../shared/autopilot/config'
import type { AutopilotState } from '../../shared/autopilot/watch'
import { parseCheckoutStatus } from '../../shared/git/checkout-status'
import type { GitCli, GitRun } from '../ports/git-cli'

export interface SyncResult {
  advanced?: boolean
  remote?: string
  problem?: AutopilotState['syncProblem']
}

function output(run: GitRun) {
  return 'reason' in run || run.exitCode !== 0 ? undefined : run.stdout
}

/** Nur der ausgecheckte Branch zählt. Ein lokaler Upstream (.) braucht kein Netz. */
function tracked(refs: string) {
  return refs.split('\n').find((row) => row.startsWith('*\0'))
}

/** Der Ordner bleibt bei lokalen Änderungen unberührt, auch bei unversionierten Dateien. */
export async function advance(git: GitCli, root: string, commit?: string) {
  const status = parseCheckoutStatus(output(await git.status(root, 'removal')) ?? '')
  if (!status || status.changes || status.conflicts) return 'dirty'
  if (output(await git.fastForward(root, commit)) === undefined) return 'diverged'
  return undefined
}

export async function synchronize(git: GitCli, root: string): Promise<SyncResult> {
  const refs = output(await git.upstream(root))
  if (refs === undefined) return { problem: 'offline' }
  const branch = tracked(refs)
  const remote = branch?.split('\0')[2]
  if (!remote || remote === '.') return {}
  if (output(await git.fetch(root, remote)) === undefined) return { problem: 'offline' }
  // Ein Branchwechsel während des Holens entwertet den Stand.
  if (tracked(output(await git.upstream(root)) ?? '') !== branch) return { problem: 'offline' }
  const before = output(await git.head(root))
  const problem = await advance(git, root)
  const after = problem ? undefined : output(await git.head(root))
  return { remote, problem, advanced: !!before && !!after && before !== after }
}

/** Je Ordner eine Frist. Geholt wird in der seriellen Lesung des Wächters. */
export function syncSchedule(later: (ms: number, run: () => void) => () => void, read: () => void) {
  let cancel: (() => void) | undefined
  let closed = false
  let pending = false
  let problem: SyncResult['problem']
  function request() {
    pending = true
    read()
  }
  function schedule(config: AutopilotConfig) {
    cancel?.()
    if (!config.on) {
      pending = false
      problem = undefined
    }
    cancel = config.on && config.fetchMinutes ? later(config.fetchMinutes * 60000, request) : undefined
  }
  return {
    schedule,
    request,
    close: () => {
      closed = true
      cancel?.()
    },
    problem: () => problem,
    async beforeRead(sync: () => Promise<SyncResult>, config: () => AutopilotConfig) {
      if (!pending || !config().on) return false
      pending = false
      const result = await sync()
      if (closed) return false
      problem = result.problem
      schedule(config())
      return true
    }
  }
}
