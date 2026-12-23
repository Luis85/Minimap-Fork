/**
 * Der Startdienst eines Kontos (mehrere-konten/04, ADR 0037): legt jedem Aufruf eines weiteren Kontos seinen
 * Konfigurationsordner als `CLAUDE_CONFIG_DIR` bei (Eintrag `config-dir` im Katalog). Das erste Konto erbt die Umgebung
 * unverändert (D12). Den Zugang fragt jeder Aufruf neu; ein entferntes Konto startet nichts (`account-missing`) und
 * fällt nie auf das erste zurück.
 */
import { CONFIG_FOLDER_VARIABLE } from '../../shared/cli-calls/config-folder'
import type { CallRequest } from '../../shared/cli-calls/types'
import type { CliCalls } from '../ports/agent-cli'

/** Womit ein Konto startet (`accessOf` in `providers/accounts.ts`). */
export interface AccountAccess {
  folder: string
  inherited: boolean
}

const missing = { reason: 'account-missing' } as const

export function accountCalls(calls: CliCalls, access: () => AccountAccess | undefined): CliCalls {
  function bound(request: CallRequest): CallRequest | undefined {
    const account = access()
    if (!account || account.inherited) return account && request
    return { ...request, env: { ...request.env, [CONFIG_FOLDER_VARIABLE]: account.folder } }
  }
  return {
    ...calls,
    async start(path, given, options, stdout) {
      const request = bound(given)
      return request ? calls.start(path, request, options, stdout) : missing
    },
    async run(path, given, options) {
      const request = bound(given)
      return request ? calls.run(path, request, options) : missing
    },
    terminal(path, given) {
      const request = bound(given)
      return request ? calls.terminal(path, request) : missing
    }
  }
}
