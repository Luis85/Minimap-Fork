/**
 * Der echte Startdienst der CLI-Aufrufe (cli-aufrufe/02, 03) über einem Ersatz von `ClaudeProcess`: Tests der Anbieter
 * sehen die Argumente, die der Zusammenbau starten würde, am Ersatz von `printClaude`, `runClaude` und `claudeTerminal`.
 */
import { claudeAgentCli } from '@src/main/adapters/platform/agent-cli'
import { createCliCalls } from '@src/main/cli-calls'
import type { AgentCli, CliCalls } from '@src/main/ports/agent-cli'
import type { ClaudeProcess } from '@src/main/ports/claude-cli'

export const cliCallsOn = (process: Partial<ClaudeProcess>): CliCalls => createCliCalls(claudeAgentCli(process))

export const cliCallsOver = (printClaude: NonNullable<ClaudeProcess['printClaude']>): CliCalls =>
  cliCallsOn({ printClaude })

/** Ein Port, der nur über Pipes startet; `run` und `terminal` gibt es hier nicht. */
export const pipeOnly = (spawn: AgentCli['spawn']): AgentCli => ({ spawn })

/** Der echte Startdienst über einem beliebigen Port, für Anbieter, die ihn selbst bauen (`launch`, cli-aufrufe/05). */
export const launchCliCalls: (cli: AgentCli) => CliCalls = createCliCalls
