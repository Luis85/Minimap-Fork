/**
 * Der Startdienst der CLI-Aufrufe (cli-aufrufe/02, ADR 0045): setzt den Aufruf eines Wegs aus dem Katalog zusammen
 * (`composeCall`) und startet ihn über den Port `AgentCli`. Kein Anbieter baut Argumente selbst. Programm und Umgebung
 * löst bisher die Plattform hinter dem Port auf (cli-aufrufe/07); gespeicherte Abweichungen folgen mit cli-aufrufe/08.
 */
import { composeCall } from '../../shared/cli-calls/compose'
import type { AgentCli, CliCalls } from '../ports/agent-cli'

export function createCliCalls(cli: AgentCli): CliCalls {
  return {
    async start(path, { overrides = {}, ...perCall }, options, stdout) {
      const plan = composeCall(path, overrides, perCall)
      if ('reason' in plan) return plan
      return cli.spawn(plan, options, stdout)
    }
  }
}
