import type { AbsolutePath } from '../../shared/brands'
import type { RemoteClaim } from '../../shared/autopilot/queue'
import type { AutopilotConfig } from '../../shared/autopilot/config'
import type { AutopilotState } from '../../shared/autopilot/watch'
import { parseCheckoutStatus } from '../../shared/git/checkout-status'
import type { GitCli, GitRun } from '../ports/git-cli'

interface SyncResult {
  advanced?: boolean
  remote?: string
  claims?: RemoteClaim[]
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
export async function advance(git: GitCli, root: string, commit?: string, active: () => boolean = () => true) {
  if (await dirty(git, root)) return 'dirty'
  if (!active()) return undefined
  if (output(await git.fastForward(root, commit)) === undefined) return 'diverged'
  return undefined
}

type ReadClaims = (git: GitCli, root: string, remote: string, base: string) => Promise<RemoteClaim[] | undefined>
export async function synchronize(
  git: GitCli,
  root: string,
  readClaims: ReadClaims,
  active: () => boolean = () => true
): Promise<SyncResult> {
  const refs = output(await git.upstream(root))
  if (refs === undefined) return { problem: 'offline' }
  const branch = tracked(refs)
  const remote = branch?.split('\0')[2]
  if (!remote || remote === '.') return {}
  if (output(await git.fetch(root, remote)) === undefined) return { problem: 'offline' }
  // Ein Branchwechsel während des Holens entwertet den Stand.
  if (tracked(output(await git.upstream(root)) ?? '') !== branch) return { problem: 'offline' }
  const before = output(await git.head(root))
  const problem = await advance(git, root, undefined, active)
  const after = problem ? undefined : output(await git.head(root))
  const claims = await readClaims(git, root, remote, branch?.split('\0')[1]?.slice('refs/heads/'.length) ?? '')
  return claims
    ? { remote, problem, claims, advanced: !!before && !!after && before !== after }
    : { problem: 'offline' }
}

/** Je Ordner eine Frist. Geholt wird in der seriellen Lesung des Wächters. */
export function syncSchedule(later: (ms: number, run: () => void) => () => void, read: () => void) {
  let cancel: (() => void) | undefined
  let closed = false
  let claims: RemoteClaim[] = []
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
    pick(candidates: string[], synced: boolean) {
      if (!candidates.length) return []
      if (!synced) {
        request()
        return []
      }
      if (problem === 'offline') return []
      if (candidates.length > 1) request()
      return candidates.slice(0, 1)
    },
    claims: () => claims,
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
      if (result.problem !== 'offline') claims = result.claims ?? []
      problem = result.problem
      schedule(config())
      return true
    }
  }
}

type Issues = ReadonlyMap<string, 'dirty' | 'diverged'>
export interface SyncHooks {
  synced?(root: AbsolutePath, event: 'fetched' | 'advanced' | 'offline'): void
  afterFetch?(root: AbsolutePath, remote: string, active: () => boolean): Promise<Issues>
  sync?(root: AbsolutePath, active: () => boolean): Promise<SyncResult>
}

export function syncReader(hooks: SyncHooks, root: AbsolutePath, active: () => boolean) {
  let issues: Issues | undefined
  function report(result: SyncResult) {
    if (result.problem === 'offline') hooks.synced?.(root, 'offline')
    if (result.remote) hooks.synced?.(root, 'fetched')
    if (result.advanced) hooks.synced?.(root, 'advanced')
  }
  return {
    issues: () => issues,
    async run() {
      const result = (await hooks.sync?.(root, active)) ?? {}
      report(result)
      if (result.problem !== 'offline')
        issues = result.remote && active() ? await hooks.afterFetch?.(root, result.remote, active) : undefined
      return result
    }
  }
}

export const afterTimeout = (ms: number, run: () => void): (() => void) => {
  const timer = setTimeout(run, ms)
  return () => clearTimeout(timer)
}

export async function dirty(git: GitCli, root: string) {
  const status = parseCheckoutStatus(output(await git.status(root, 'removal')) ?? '')
  return !status || !!status.changes || !!status.conflicts
}
