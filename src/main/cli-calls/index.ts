/**
 * Der Startdienst der CLI-Aufrufe (cli-aufrufe/02, ADR 0045): setzt den Aufruf eines Wegs aus dem Katalog zusammen
 * (`composeCall`) und startet ihn über den Port `AgentCli`, je Art des Wegs (cli-aufrufe/03): über Pipes, einmal ausgeführt
 * mit der Umgebung der Plattform oder als Befehl für die PTY. Kein Anbieter baut Argumente selbst.
 * Programm und Umgebung löst die Plattform hinter dem Port auf (cli-aufrufe/07); die gespeicherten Abweichungen je Weg
 * (`stored`, cli-aufrufe/08) fragt jeder Start neu, so wirkt eine Änderung auf den nächsten Start.
 *
 * Hat ein Weg von Claude Zusatzargumente, fragt der Dienst vor dem Start `claude --help` (Probe des Katalogs); ein
 * Flag, das die Hilfe nicht nennt, ist `flag-unknown`. Der Befehl für die PTY entsteht ohne Warten: Er nimmt die
 * Hilfe der letzten Probe, ohne eine gilt „nicht prüfbar“.
 */
import { composeCall } from '../../shared/cli-calls/compose'
import { inheritance } from '../../shared/cli-calls/environment'
import type { CallPlan, CallRequest, PathOverrides, StoredOverrides } from '../../shared/cli-calls/types'
import { cliCallPath } from '../../shared/cli-calls/catalog'
import type { AgentCli, CliCalls } from '../ports/agent-cli'

type Launcher = 'spawn' | 'run' | 'terminal'

/**
 * Wie der Port einen Aufruf startet: `pipe` über Pipes, `terminal` als Befehl für die PTY; `run` über Pipes, wenn der
 * Weg nur die Allowlist erbt (bei Claude `claude -p`: Proben, Kontingent, Commit-Vorschlag), sonst einmal mit der
 * ganzen Umgebung (`--bg`, Befehle der Sessions).
 */
function launcher(plan: CallPlan): Launcher {
  if (plan.mode !== 'run') return plan.mode === 'pipe' ? 'spawn' : 'terminal'
  return typeof inheritance(plan.path) === 'object' ? 'spawn' : 'run'
}

/** Der Aufruf, wenn er sich zusammensetzen lässt und der Port ihn so startet, wie der Aufrufer es will. */
function planned(path: string, { overrides = {}, ...perCall }: CallRequest, wanted: Launcher) {
  const plan = composeCall(path, overrides, perCall)
  if ('reason' in plan) return plan
  return launcher(plan) === wanted ? plan : unsupported
}

const unsupported = { reason: 'path-unsupported' } as const

/** Die gespeicherten Abweichungen, darüber die des Aufrufs. */
function merged(own: PathOverrides, given: PathOverrides | undefined): PathOverrides {
  if (!given) return own
  return {
    entries: { ...own.entries, ...given.entries },
    extra: [...(own.extra ?? []), ...(given.extra ?? [])],
    env: [...(own.env ?? []), ...(given.env ?? [])]
  }
}

const HELP_LIMIT = 131072

export function createCliCalls(cli: AgentCli, stored: StoredOverrides = () => ({})): CliCalls {
  let lastHelp: string | undefined

  /** `claude --help` über die Probe des Katalogs; `undefined`, wenn sie sich nicht lesen lässt. */
  async function claudeHelp(): Promise<string | undefined> {
    const probe = composeCall('claude.probe', {}, { values: { help: 'present' } })
    if ('reason' in probe) return undefined
    let text = ''
    const options = { deadline: Date.now() + 10000, signal: AbortSignal.timeout(10000) }
    const result = await cli.spawn(probe, options, (part) => {
      if (text.length <= HELP_LIMIT) text += part
    })
    if ('reason' in result || result.exitCode !== 0 || !/(^|\s)--?[A-Za-z]/.test(text)) return undefined
    lastHelp = text
    return text
  }

  const checked = (path: string, request: CallRequest): CallRequest => ({
    ...request,
    overrides: merged(stored(path), request.overrides)
  })
  const needsHelp = (path: string, request: CallRequest) =>
    request.help === undefined && !!request.overrides?.extra?.length && cliCallPath(path)?.provider === 'claude'

  async function prepared(path: string, given: CallRequest): Promise<CallRequest> {
    const request = checked(path, given)
    if (!needsHelp(path, request)) return request
    const help = await claudeHelp().catch(() => undefined)
    return help === undefined ? request : { ...request, help }
  }

  return {
    pipes: cli.pipes ?? true,
    async start(path, request, options, stdout) {
      const plan = planned(path, await prepared(path, request), 'spawn')
      return 'reason' in plan ? plan : cli.spawn(plan, options, stdout)
    },
    async run(path, request, options) {
      const plan = planned(path, await prepared(path, request), 'run')
      if ('reason' in plan) return plan
      return cli.run ? cli.run(plan, options) : unsupported
    },
    terminal(path, given) {
      const request = checked(path, given)
      const help = needsHelp(path, request) ? lastHelp : undefined
      const plan = planned(path, help === undefined ? request : { ...request, help }, 'terminal')
      if ('reason' in plan) return plan
      return cli.terminal ? cli.terminal(plan) : unsupported
    }
  }
}

/**
 * Ein Startdienst, der schon gebaut ist, mit den gespeicherten Abweichungen je Weg (cli-aufrufe/08): Der Zusammenbau
 * kennt sie erst nach den Teilen der Plattform (`AppParts.claudeCalls`). Ohne `stored` bleibt er, wie er ist.
 */
export function withStoredOverrides(calls: CliCalls, stored?: StoredOverrides): CliCalls {
  if (!stored) return calls
  const withStored = (path: string, request: CallRequest): CallRequest => ({
    ...request,
    overrides: merged(stored(path), request.overrides)
  })
  return {
    pipes: calls.pipes,
    start: (path, request, options, stdout) => calls.start(path, withStored(path, request), options, stdout),
    run: (path, request, options) => calls.run(path, withStored(path, request), options),
    terminal: (path, request) => calls.terminal(path, withStored(path, request))
  }
}

export { createProgramLookup, type ProgramLookup } from './programs'
export { createCliCallOverrides, type CliCallOverrides, type OverrideChange, type OverrideReset } from './overrides'
