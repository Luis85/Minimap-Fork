/**
 * Der Startdienst der CLI-Aufrufe (cli-aufrufe/02, ADR 0045): setzt den Aufruf eines Wegs aus dem Katalog zusammen
 * (`composeCall`) und startet ihn über den Port `AgentCli`, je Art des Wegs (cli-aufrufe/03): über Pipes, einmal ausgeführt
 * mit der Umgebung der Plattform oder als Befehl für die PTY. Kein Anbieter baut Argumente selbst.
 * Ist für Claude ein Programm gewählt, fragt jeder Start die Programmsuche (`programs`, cli-aufrufe/48) und startet nur
 * dieses; besteht es die Prüfung nicht, startet nichts. Ohne Wahl löst die Plattform hinter dem Port Programm und
 * Umgebung auf (cli-aufrufe/07) und merkt sie sich, so läuft die Login-Shell nicht je Start. Die gespeicherten Abweichungen je Weg
 * (`stored`, cli-aufrufe/08) fragt jeder Start neu, so wirkt eine Änderung auf den nächsten Start; ebenso die
 * wirksame Abbildung eines Profils (`profile`, cli-aufrufe/29), die die Prüfungen der Adapter nehmen. Die Abweichungen
 * der Profile eines Wegs mit `profilesFrom` kommen von jenem Weg (Q44: `claude --bg` folgt dem Terminalprofil).
 *
 * Hat ein Weg von Claude Zusatzargumente, fragt der Dienst vor dem Start die Hilfe bei der Programmsuche, die
 * sie je Stand der Datei einmal liest (`claude --help`, cli-aufrufe/49); ein
 * Flag, das die Hilfe nicht nennt, ist `flag-unknown`. Der Befehl für die PTY entsteht ohne Warten: Was zu klären
 * ist, klärt `terminalReady` davor (cli-aufrufe/45), und sein Ergebnis geht an `terminal`; ohne es gilt „nicht prüfbar“.
 *
 * Nennen die Zusätze eines Wegs Vorlagenvariablen (cli-aufrufe/35, Q26), gibt der Dienst jedem Aufruf ihren Kontext
 * (`callTemplate`): Datum und Sprache, die Umgebung aus dem Startordner, darüber, was der Aufrufer weiß; Branch und
 * Basis liest er über `branches` im Startordner, wenn die Zusätze sie nennen. Der Befehl für die PTY wartet nicht:
 * Er nimmt Branch und Basis nur aus dem Kontext des Aufrufers (`fillStartInput`).
 */
import { composeCall } from '../../shared/cli-calls/compose'
import { inheritance } from '../../shared/cli-calls/environment'
import { effectiveProfile, withProfileSource } from '../../shared/cli-calls/profile-overrides'
import type {
  CallPlan,
  CallRequest,
  CallValues,
  PathOverrides,
  ProfileId,
  StoredOverrides
} from '../../shared/cli-calls/types'
import { cliCallPath } from '../../shared/cli-calls/catalog'
import { withCallTemplate, withGitTemplate, type ReadBranches } from '../../shared/cli-calls/template'
import type { Refused } from '../../shared/file-problem'
import type { AgentCli, CallPrograms, CliCalls, ProgramReason, TerminalReady } from '../ports/agent-cli'
import { noPrograms } from './programs'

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

/** Die gespeicherten Abweichungen, darüber die des Aufrufs; die Abbildung je Profil Wert für Wert. */
function merged(own: PathOverrides, given: PathOverrides | undefined): PathOverrides {
  if (!given) return own
  const profiles: Partial<Record<ProfileId, CallValues>> = { ...own.profiles }
  for (const [id, values] of Object.entries(given.profiles ?? {}) as [ProfileId, CallValues][])
    profiles[id] = { ...profiles[id], ...values }
  return {
    entries: { ...own.entries, ...given.entries },
    extra: [...(own.extra ?? []), ...(given.extra ?? [])],
    env: [...(own.env ?? []), ...(given.env ?? [])],
    profiles
  }
}

export function createCliCalls(
  cli: AgentCli,
  given: StoredOverrides = () => ({}),
  branches?: ReadBranches,
  programs: CallPrograms = noPrograms
): CliCalls {
  // Die Abweichungen der Profile eines Wegs mit `profilesFrom` kommen von jenem Weg (Q44).
  const stored: StoredOverrides = (path) => withProfileSource(path, given)

  const choice = (path: string) => (cliCallPath(path)?.provider === 'claude' ? programs.chosen('claude') : undefined)

  /** Das gewählte und geprüfte Programm eines Wegs; leer ohne Wahl, dann startet die Plattform das gefundene. */
  async function chosenProgram(path: string): Promise<{ program?: string } | Refused<ProgramReason>> {
    if (choice(path) === undefined) return {}
    const found = await programs.locate('claude')
    return 'reason' in found ? found : { program: found.file }
  }

  const checked = (path: string, request: CallRequest): CallRequest => ({
    ...request,
    overrides: merged(stored(path), request.overrides)
  })
  const needsHelp = (path: string, request: CallRequest) =>
    request.help === undefined && !!request.overrides?.extra?.length && cliCallPath(path)?.provider === 'claude'

  async function prepared(path: string, given: CallRequest, cwd: string | undefined): Promise<CallRequest> {
    const request = await withGitTemplate(path, checked(path, given), cwd, branches)
    if (!needsHelp(path, request)) return request
    const help = await programs.help(path)
    return help === undefined ? request : { ...request, help }
  }

  return {
    pipes: cli.pipes ?? true,
    programs,
    profile: (path, chosen) => effectiveProfile(path, chosen, stored(path)),
    overrides: stored,
    async start(path, request, options, stdout) {
      const plan = planned(path, await prepared(path, request, options.cwd), 'spawn')
      if ('reason' in plan) return plan
      const chosen = await chosenProgram(path)
      if ('reason' in chosen) return chosen
      return cli.spawn(plan, chosen.program === undefined ? options : { ...options, ...chosen }, stdout)
    },
    async run(path, request, options) {
      const plan = planned(path, await prepared(path, request, options?.cwd), 'run')
      if ('reason' in plan) return plan
      if (!cli.run) return unsupported
      const chosen = await chosenProgram(path)
      if ('reason' in chosen) return chosen
      return cli.run(plan, chosen.program === undefined ? options : { ...options, ...chosen })
    },
    terminalReady(path) {
      const asksHelp = needsHelp(path, checked(path, { values: {} }))
      if (!asksHelp && choice(path) === undefined) return undefined
      return (async (): Promise<TerminalReady> => {
        const chosen = await chosenProgram(path)
        if ('reason' in chosen || !asksHelp) return chosen
        const help = await programs.help(path)
        return help === undefined ? chosen : { ...chosen, help }
      })()
    },
    terminal(path, given, ready = {}) {
      if ('reason' in ready) return ready
      const request = withCallTemplate(checked(path, given), undefined)
      const help = needsHelp(path, request) ? ready.help : undefined
      const plan = planned(path, help === undefined ? request : { ...request, help }, 'terminal')
      if ('reason' in plan) return plan
      if (!cli.terminal) return unsupported
      // Ohne `terminalReady` gilt der gewählte Pfad ungeprüft: Er scheitert eher, als dass ein anderes Programm startet.
      const program = ready.program ?? choice(path)
      return program === undefined ? cli.terminal(plan) : cli.terminal(plan, program)
    }
  }
}

export type { ReadBranches } from '../../shared/cli-calls/template'
export { createProgramLookup, noPrograms, type ProgramLookup } from './programs'
export { createCliCallOverrides, type CliCallOverrides } from './overrides'
