/**
 * Der Port `AgentCli` über `printClaude` (cli-aufrufe/02): Die Plattform sucht `claude`, filtert die Umgebung mit der
 * Allowlist und startet über Pipes. Zusatz- und Protokollvariablen des Aufrufs kommen nach dem Filter dazu; was
 * `withAgentEnvironment` und `withPrintSessionTokens` je Start setzen, legt sich zuletzt darüber.
 */
import type { AgentCli } from '../../ports/agent-cli'
import type { ClaudeProcess } from '../../ports/claude-cli'

export function claudeAgentCli(process: Pick<ClaudeProcess, 'printClaude'>): AgentCli {
  return {
    async spawn({ args, env, stdin }, options, stdout) {
      if (!process.printClaude) return { reason: 'not-installed' }
      const variables = Object.keys(env).length ? { env } : {}
      return process.printClaude(args, { ...options, ...variables, stdin }, stdout)
    }
  }
}
