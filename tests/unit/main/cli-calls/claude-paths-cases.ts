/**
 * Wie die Aufzeichnung der übrigen Claude-Wege (cli-aufrufe/03) die Adapter über einer Ersatz-Plattform baut. Nur
 * dieser Teil folgt der Migration; Fälle und Aufzeichnungen bleiben.
 */
import { attachCommand, claudeCli } from '@src/main/adapters/claude-cli'
import { checkAccess } from '@src/main/adapters/claude-native/access'
import { probeClaude } from '@src/main/adapters/claude-native/protocol'
import { claudeProvider } from '@src/main/adapters/claude-provider'
import { createBackgroundTurns } from '@src/main/adapters/claude-provider/background-turns'
import { claudePrintAuth, claudeTurns } from '@src/main/adapters/claude-provider/turns'
import { claudeQuota } from '@src/main/adapters/quota/claude'
import { createCommitSuggest } from '@src/main/git/commit-suggest'
import type { ClaudeProcess, StartInput } from '@src/main/ports/claude-cli'
import type { TurnInput } from '@src/shared/agent-provider'
import { absolutePath } from '@src/shared/brands'
import { bypassDisclaimerArguments, newSessionArguments } from '@src/shared/claude/claude-cli'
import { fakeClaudeData } from '@tests/fakes/claude-data'

/** Ein festgehaltener Start an der Plattform. */
export interface Recorded {
  launcher: 'print' | 'run' | 'terminal'
  args: string[]
  env?: Record<string, string>
  stdin?: string
  cwd?: string | null
}

type Platform = Required<ClaudeProcess>
const signal = () => new AbortController().signal
const policy = {
  available: async () => true,
  managedMcpCommand: async () => '/opt/Minimap/bin/minimap-inbox',
  permissions: async () => ({ allow: ['Read'], deny: ['Bash'] }),
  savedBackgroundOptions: async () => true
}

export const claudeCase = {
  async turn(platform: Platform, input: TurnInput) {
    for await (const _event of claudeTurns(platform.printClaude, policy).startTurn(input, signal()));
  },
  backgroundTurns: (platform: Platform) => createBackgroundTurns(platform.printClaude, policy),
  cli: (platform: Platform) => claudeCli(platform),
  terminal: (platform: Platform, input: StartInput) => platform.claudeTerminal(newSessionArguments(input)),
  disclaimer: (platform: Platform) => platform.claudeTerminal(bypassDisclaimerArguments),
  attach: (platform: Platform, attachId: string) => attachCommand(platform, attachId as never),
  runAuth: (platform: Platform) =>
    claudeProvider(
      { runClaude: platform.runClaude, claudeTerminal: platform.claudeTerminal },
      claudeCli(platform),
      fakeClaudeData().data
    ).authStatus(),
  access: (platform: Platform, cwd?: string) => checkAccess(platform.printClaude, async () => true, signal(), cwd),
  printAuth: (platform: Platform) =>
    claudePrintAuth(platform.printClaude, {
      cwd: '/projekt',
      stdin: '',
      deadline: Date.now() + 1000,
      signal: signal()
    }),
  probe: (platform: Platform, safeMode: boolean) =>
    probeClaude(platform.printClaude, async () => true, signal(), false, safeMode),
  quota: (platform: Platform) => claudeQuota(platform, signal()),
  commit: (platform: Platform, parts: Omit<Parameters<typeof createCommitSuggest>[0], 'print'>) =>
    createCommitSuggest({ ...parts, print: platform.printClaude }).suggest(absolutePath('/repo'), 1, 1)
}
