/**
 * Der Startdienst der CLI-Aufrufe (cli-aufrufe/02, ADR 0045): setzt den Aufruf eines Wegs aus dem Katalog zusammen
 * (`composeCall`) und startet ihn über den Port `AgentCli`, je Art des Wegs (cli-aufrufe/03): über Pipes, einmal ausgeführt
 * mit der Umgebung der Plattform oder als Befehl für die PTY. Kein Anbieter baut Argumente selbst.
 * Programm und Umgebung löst bisher die Plattform hinter dem Port auf (cli-aufrufe/07); gespeicherte Abweichungen
 * folgen mit cli-aufrufe/08.
 */
import { cliCallPath } from '../../shared/cli-calls/catalog'
import { composeCall } from '../../shared/cli-calls/compose'
import type { CallPlan, CallRequest } from '../../shared/cli-calls/types'
import type { AgentCli, CliCalls } from '../ports/agent-cli'

type Launcher = 'spawn' | 'run' | 'terminal'

/**
 * Wie der Port einen Aufruf startet: `pipe` über Pipes, `terminal` als Befehl für die PTY; `run` über Pipes, wenn der
 * Weg nur die Allowlist erbt (bei Claude `claude -p`: Proben, Kontingent, Commit-Vorschlag), sonst einmal mit der
 * ganzen Umgebung (`--bg`, Befehle der Sessions).
 */
function launcher(plan: CallPlan): Launcher {
  if (plan.mode !== 'run') return plan.mode === 'pipe' ? 'spawn' : 'terminal'
  const inherits = cliCallPath(plan.path)?.entries.find((entry) => entry.kind === 'env' && entry.name === '*')
  return typeof inherits?.default === 'object' ? 'spawn' : 'run'
}

/** Der Aufruf, wenn er sich zusammensetzen lässt und der Port ihn so startet, wie der Aufrufer es will. */
function planned(path: string, { overrides = {}, ...perCall }: CallRequest, wanted: Launcher) {
  const plan = composeCall(path, overrides, perCall)
  if ('reason' in plan) return plan
  return launcher(plan) === wanted ? plan : unsupported
}

const unsupported = { reason: 'path-unsupported' } as const

export function createCliCalls(cli: AgentCli): CliCalls {
  return {
    pipes: cli.pipes ?? true,
    async start(path, request, options, stdout) {
      const plan = planned(path, request, 'spawn')
      return 'reason' in plan ? plan : cli.spawn(plan, options, stdout)
    },
    async run(path, request, options) {
      const plan = planned(path, request, 'run')
      if ('reason' in plan) return plan
      return cli.run ? cli.run(plan, options) : unsupported
    },
    terminal(path, request) {
      const plan = planned(path, request, 'terminal')
      if ('reason' in plan) return plan
      return cli.terminal ? cli.terminal(plan) : unsupported
    }
  }
}
