/**
 * Der echte Startdienst der CLI-Aufrufe (cli-aufrufe/02) über einem Ersatz von `printClaude`: Tests der Anbieter sehen
 * die Argumente, die der Zusammenbau starten würde, am Ersatz.
 */
import { claudeAgentCli } from '@src/main/adapters/platform/agent-cli'
import { createCliCalls } from '@src/main/cli-calls'
import type { CliCalls } from '@src/main/ports/agent-cli'
import type { ClaudeProcess } from '@src/main/ports/claude-cli'

export const cliCallsOver = (printClaude: NonNullable<ClaudeProcess['printClaude']>): CliCalls =>
  createCliCalls(claudeAgentCli({ printClaude }))
