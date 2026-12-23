import { tmpdir } from 'node:os'
import type { AccountQuota } from '../../ports/account-quota'
import type { CliCalls, Readable } from '../../ports/agent-cli'
import { parsedJson } from '../../../shared/workflow/repo-config'
import { checkAccess } from '../claude-native/access'
import { startPrint } from '../claude-native/request'
import { claudeWindows } from './parse'

// Steueranfrage des Agent SDK. Keine Nutzernachricht und keine Sessiondatei.
const request =
  JSON.stringify({
    type: 'control_request',
    request_id: 'quota',
    request: { subtype: 'get_usage', skip_behaviors: true }
  }) + '\n'
/** Über den Startdienst (`claude.quota`, cli-aufrufe/03): isoliert, ohne MCP-Server und ohne Sessiondatei. */
export async function claudeQuota(calls: CliCalls, signal: AbortSignal) {
  if (!calls.pipes) return []
  let output = ''
  const result = await startPrint(
    calls,
    { path: 'claude.quota', request: { values: {}, input: { kind: 'stream-json', value: request } } },
    { cwd: tmpdir(), signal, deadline: Date.now() + 14000 },
    (chunk) => {
      if (output.length < 262144) output += chunk
    }
  )
  if ('reason' in result || result.exitCode !== 0 || output.length > 262144) return []
  return output.split('\n').flatMap((line) => claudeWindows(parsedJson(line)))
}

/**
 * Die Quelle eines Kontos (mehrere-konten/09); `calls` gehört zu ihm, `readable` fragt jedes Lesen neu. Muss die
 * Anmeldung passen, liest zuerst `claude auth status` im selben Ordner: Abgemeldet, ein anderer Zugang oder ein
 * doppeltes Konto ergibt keine Fenster.
 */
export function claudeAccountQuota(id: string, calls: CliCalls, readable: () => Readable): AccountQuota {
  async function fits(signal: AbortSignal) {
    const allowed = readable()
    if (typeof allowed === 'boolean') return allowed
    const login = await checkAccess(calls, async () => true, signal, tmpdir())
    return login.state === 'ready' && allowed(login.accountId)
  }
  return { id, read: async (signal) => (calls.pipes && (await fits(signal)) ? claudeQuota(calls, signal) : []) }
}
