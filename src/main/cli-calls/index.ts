/**
 * Der Startdienst der CLI-Aufrufe (cli-aufrufe/02, ADR 0045): setzt den Aufruf eines Wegs aus dem Katalog zusammen
 * (`composeCall`) und startet ihn über den Port `AgentCli`, je Art des Wegs (cli-aufrufe/03): mit der Allowlist über
 * Pipes, einmal mit der Umgebung der Plattform oder als Befehl für die PTY. Kein Anbieter baut Argumente selbst.
 * Programm und Umgebung löst bisher die Plattform hinter dem Port auf (cli-aufrufe/07); gespeicherte Abweichungen
 * folgen mit cli-aufrufe/08.
 */
import { composeCall } from '../../shared/cli-calls/compose'
import type { CallPlan, CallRequest } from '../../shared/cli-calls/types'
import type { AgentCli, CliCalls } from '../ports/agent-cli'

/** Der Aufruf, wenn er sich zusammensetzen lässt und so startet, wie der Aufrufer ihn starten will. */
function planned(path: string, { overrides = {}, ...perCall }: CallRequest, fits: (plan: CallPlan) => boolean) {
  const plan = composeCall(path, overrides, perCall)
  if ('reason' in plan) return plan
  return fits(plan) ? plan : ({ reason: 'path-unsupported' } as const)
}

export function createCliCalls(cli: AgentCli): CliCalls {
  return {
    pipes: cli.pipes,
    async start(path, request, options, stdout) {
      const plan = planned(path, request, (it) => it.mode !== 'terminal' && it.environment === 'allowlist')
      return 'reason' in plan ? plan : cli.spawn(plan, options, stdout)
    },
    async run(path, request, options) {
      const plan = planned(path, request, (it) => it.mode === 'run' && it.environment === 'platform')
      return 'reason' in plan ? plan : cli.run(plan, options)
    },
    terminal(path, request) {
      const plan = planned(path, request, (it) => it.mode === 'terminal')
      return 'reason' in plan ? plan : cli.terminal(plan)
    }
  }
}
