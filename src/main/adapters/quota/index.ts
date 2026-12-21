/**
 * Das Kontingent je Anbieter. Das Programm kommt aus der einen Programmsuche (`LocateProgram`, cli-aufrufe/07):
 * dasselbe `codex` und `agy` wie für Chat, Terminal und Turns, mit gewähltem Pfad.
 */
import { execFile } from 'node:child_process'
import { tmpdir } from 'node:os'
import { promisify } from 'node:util'
import { composeCall } from '../../../shared/cli-calls/compose'
import { parsedJson } from '../../../shared/workflow/repo-config'
import type { AccountQuota } from '../../ports/account-quota'
import type { CliCalls, LocateProgram } from '../../ports/agent-cli'
import { claudeQuota } from './claude'
import { codexQuota } from './codex'
import { antigravityWindows } from './parse'

/**
 * Der Pfad des Programms; ohne Fund oder bei unpassendem gewähltem Pfad keiner. Eine Batch-Datei (`agy.cmd`) startet
 * `execFile` ohne Shell nicht; das Kontingent liest dann nichts, wie vor der einen Suche.
 */
async function fileOf(locate: LocateProgram, provider: 'codex' | 'antigravity') {
  const found = await locate(provider)
  return 'reason' in found || /\.(cmd|bat)$/i.test(found.file) ? undefined : found.file
}

/** `agy usage --json` aus dem Weg `antigravity.quota` des Katalogs (cli-aufrufe/05); erbt die Umgebung. */
async function antigravity(locate: LocateProgram, signal: AbortSignal) {
  const file = await fileOf(locate, 'antigravity')
  const plan = composeCall('antigravity.quota', {}, { values: {} })
  if (!file || 'reason' in plan) return []
  const child = promisify(execFile)(file, plan.args, {
    cwd: tmpdir(),
    windowsHide: true,
    signal,
    maxBuffer: 524288
  })
  child.child.stdin?.end()
  const { stdout } = await child
  return antigravityWindows(parsedJson(stdout))
}

export function accountQuotas(
  locate: LocateProgram,
  /** Der Startdienst für `claude.quota`; ohne ihn liest Claude kein Kontingent. */
  calls?: CliCalls
): AccountQuota[] {
  return [
    { id: 'claude', read: async (signal) => (calls ? claudeQuota(calls, signal) : []) },
    {
      id: 'codex',
      async read(signal) {
        const file = await fileOf(locate, 'codex')
        return file ? codexQuota(file, signal) : []
      }
    },
    {
      id: 'antigravity',
      installed: async () => !!(await fileOf(locate, 'antigravity')),
      read: (signal) => antigravity(locate, signal)
    }
  ]
}
