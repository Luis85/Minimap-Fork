/**
 * Claude über die CLI auf dem echten System, je Konto (mehrere-konten/04): Sessions, Turns und Einstellungen aus dem
 * Ordner des Kontos, jeder Aufruf über seinen Startdienst. Ohne Konto entsteht der Anbieter des ersten.
 */
import { FIRST_ACCOUNT } from '../../shared/accounts/account'
import type { StoredOverrides } from '../../shared/cli-calls/types'
import type { PromptText } from '../../shared/prompts/compose'
import { accountPlatform } from '../adapters/claude-account'
import { claudeCli } from '../adapters/claude-cli'
import { accountSessionStore, claudeData } from '../adapters/claude-data'
import { claudeProvider, claudeTurnSettings } from '../adapters/claude-provider'
import { claudeAgentCli } from '../adapters/platform/agent-cli'
import { accountQuotas } from '../adapters/quota'
import { claudeAccountQuota } from '../adapters/quota/claude'
import { createCliCalls, withStoredOverrides, type ReadBranches } from '../cli-calls'
import { withAgentEnvironment, type EndpointVariables } from '../mcp-endpoint'
import type { AccountPlace, ClaudeAccounts, CliCalls } from '../ports/agent-cli'
import type { FileWatcher } from '../ports/file-watcher'
import type { HostPlatform } from '../ports/host-platform'
import type { Logger } from '../ports/logger'
import type { AccountAgent, AppParts } from './app-parts'

interface Shared {
  log: Logger
  watcher: FileWatcher
  environment: EndpointVariables
  stored: StoredOverrides | undefined
  branches: ReadBranches
  promptText: PromptText | undefined
  accounts: ClaudeAccounts
}

export function claudeAgentsOn(platform: HostPlatform, shared: Shared): (account?: AccountPlace) => AccountAgent {
  const { log, watcher, environment, stored, branches, promptText, accounts } = shared
  return (account) => {
    const id = account?.id ?? FIRST_ACCOUNT.id
    const place = account ? accountPlatform(platform, account.folder) : platform
    // Das Agent SDK liest den Ordner aus der Umgebung: ein weiteres Konto bekommt darum einen eigenen Worker (R1).
    const store = account && accountSessionStore(account.folder)
    const preferences = claudeData(place, log, watcher, store)
    const plain = createCliCalls(claudeAgentCli(withAgentEnvironment(place, environment)), stored, branches)
    const calls = accounts.calls(plain, id)
    const agent = claudeProvider(calls, claudeCli(calls), preferences, claudeTurnSettings(place), promptText, id)
    return { ...agent, preferences, ...(store && { dispose: store.dispose }) }
  }
}

/** Das Kontingent je Konto (mehrere-konten/09): jede Quelle über den Startdienst ihres Kontos, das erste wie bisher. */
export function quotaParts(
  platform: Pick<HostPlatform, 'id'>,
  calls: CliCalls,
  accounts: ClaudeAccounts
): Required<Pick<AppParts, 'accountQuotas' | 'furtherQuota'>> {
  const furtherQuota = (id: string, stored?: StoredOverrides) =>
    claudeAccountQuota(id, accounts.calls(withStoredOverrides(calls, stored), id), () => accounts.readable(id))
  return {
    accountQuotas: (locate, stored) =>
      accountQuotas(locate, platform.id, furtherQuota(FIRST_ACCOUNT.id, stored), stored),
    furtherQuota
  }
}
