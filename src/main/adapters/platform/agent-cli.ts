/**
 * Der Port `AgentCli` über `ClaudeProcess` (cli-aufrufe/02, 03): Die Plattform sucht `claude` und startet es. Über
 * Pipes (`printClaude`) filtert sie die Umgebung mit der Allowlist; Zusatz- und Protokollvariablen des Aufrufs kommen
 * nach dem Filter dazu, was `withAgentEnvironment` und `withPrintSessionTokens` je Start setzen, legt sich zuletzt
 * darüber. Einmal ausgeführt (`runClaude`) und in der PTY (`claudeTerminal`) erbt `claude` die Umgebung der Plattform;
 * die Variablen des Aufrufs kommen dazu. Ohne Variablen bleibt der Aufruf an der Plattform, wie er war.
 */
import type { AgentCli } from '../../ports/agent-cli'
import type { ClaudeProcess } from '../../ports/claude-cli'

const variables = (env: Readonly<Record<string, string>>) => (Object.keys(env).length ? { env } : {})

export function claudeAgentCli(process: Partial<ClaudeProcess>): AgentCli {
  return {
    pipes: !!process.printClaude,
    async spawn({ args, env, stdin }, options, stdout) {
      if (!process.printClaude) return { reason: 'not-installed' }
      return process.printClaude(args, { ...options, ...variables(env), stdin }, stdout)
    },
    async run({ args, env }, options) {
      if (!process.runClaude) throw new Error('claude')
      const given = { ...options, ...variables(env) }
      return Object.keys(given).length ? process.runClaude(args, given) : process.runClaude(args)
    },
    terminal({ args, env }) {
      if (!process.claudeTerminal) throw new Error('claude')
      const command = process.claudeTerminal(args)
      return Object.keys(env).length ? { ...command, env: { ...command.env, ...env } } : command
    }
  }
}
