/**
 * Claude über die CLI auf dem echten System, je Konto (mehrere-konten/04): Sessions, Turns und Einstellungen aus dem
 * Ordner des Kontos, jeder Aufruf über seinen Startdienst. Ohne Konto entsteht der Anbieter des ersten.
 */
import { FIRST_ACCOUNT } from '../../shared/accounts/account'
import type { StoredOverrides } from '../../shared/cli-calls/types'
import type { PromptTextOf } from '../../shared/prompts/text-of'
import { accountPlatform } from '../adapters/claude-account'
import { claudeCli } from '../adapters/claude-cli'
import { accountSessionStore, claudeData } from '../adapters/claude-data'
import { claudeProvider, claudeTurnSettings } from '../adapters/claude-provider'
import { claudeAgentCli } from '../adapters/platform/agent-cli'
import { accountQuotas } from '../adapters/quota'
import { claudeAccountQuota } from '../adapters/quota/claude'
import { createCliCalls, type ReadBranches } from '../cli-calls'
import { withAgentEnvironment, type EndpointVariables } from '../mcp-endpoint'
import type { AccountPlace, CallPrograms, ClaudeAccounts } from '../ports/agent-cli'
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
  promptText: PromptTextOf | undefined
  accounts: ClaudeAccounts
  /** Die eine Programmsuche (cli-aufrufe/48), für jedes Konto dieselbe. */
  programs: CallPrograms | undefined
}

export function claudeAgentsOn(platform: HostPlatform, shared: Shared): (account?: AccountPlace) => AccountAgent {
  const { log, watcher, environment, stored, branches, promptText, accounts, programs } = shared
  return (account) => {
    const id = account?.id ?? FIRST_ACCOUNT.id
    const place = account ? accountPlatform(platform, account.folder) : platform
    // Das Agent SDK liest den Ordner aus der Umgebung: ein weiteres Konto bekommt darum einen eigenen Worker (R1).
    const store = account && accountSessionStore(account.folder)
    const preferences = claudeData(place, log, watcher, store)
    const cli = claudeAgentCli(withAgentEnvironment(place, environment))
    const plain = createCliCalls(cli, stored, branches, programs, platform)
    const calls = accounts.calls(plain, id)
    const agent = claudeProvider(calls, claudeCli(calls), preferences, claudeTurnSettings(place), promptText, id)
    return { ...agent, preferences, ...(store && { dispose: store.dispose }) }
  }
}

/** Das Kontingent je Konto (mehrere-konten/09): jede Quelle über den Startdienst ihres Kontos, das erste wie bisher. */
export function quotaParts(accounts: ClaudeAccounts): Required<Pick<AppParts, 'accountQuotas' | 'furtherQuota'>> {
  const furtherQuota: NonNullable<AppParts['furtherQuota']> = (id, calls) =>
    claudeAccountQuota(id, accounts.calls(calls, id), () => accounts.readable(id))
  return { accountQuotas: (calls) => accountQuotas(calls, furtherQuota(FIRST_ACCOUNT.id, calls)), furtherQuota }
}
