/**
 * Naht „Agenten-CLI“ (cli-aufrufe/02, ADR 0045): startet einen fertigen Aufruf aus dem Startdienst
 * (`src/main/cli-calls/`). Umgesetzt in `adapters/platform/agent-cli.ts` über `ClaudeProcess`: Pipes mit der Allowlist
 * über `printClaude`, einmal ausgeführt mit der Umgebung der Plattform über `runClaude`, der Befehl für die PTY über
 * `claudeTerminal` (cli-aufrufe/03). Das Programm sucht bisher die Plattform; die Programmsuche folgt mit cli-aufrufe/07.
 */
import type { Refused } from '../../shared/file-problem'
import type { CallPlan, CallRequest, CliCallReason } from '../../shared/cli-calls/types'
import type { ClaudePrintOptions, ClaudePrintResult, ShellResult, TerminalCommand } from './claude-cli'

/** Wie ein Aufruf über Pipes läuft; Eingabe und Variablen kommen aus dem Aufruf. */
export type AgentCliOptions = Omit<ClaudePrintOptions, 'stdin' | 'env'>

/** Wie ein Aufruf mit der Umgebung der Plattform einmal läuft; `timing` misst die Teile des Starts. */
export interface AgentRunOptions {
  cwd?: string
  timing?: string
}

export interface AgentCli {
  /** Ob der Port über Pipes starten kann (bei Claude `printClaude`); fehlt es, kann er es. */
  readonly pipes?: boolean
  /** Startet `plan` mit stdin und stdout; ein Exit-Code ungleich 0 ist ein Ergebnis. */
  spawn(plan: CallPlan, options: AgentCliOptions, stdout: (text: string) => void): Promise<ClaudePrintResult>
  /** Führt `plan` einmal mit der Umgebung der Plattform aus; scheitert der Start, wirft es wie `runClaude`. */
  run?(plan: CallPlan, options?: AgentRunOptions): Promise<ShellResult>
  /** Der Befehl für die PTY; die PTY bleibt beim Terminal-Vertrag (ADR 0026). */
  terminal?(plan: CallPlan): TerminalCommand
}

/** Der Startdienst, wie ein Anbieter ihn sieht; der Zusammenbau gibt ihn dem Anbieter. */
export interface CliCalls {
  /** Ob `start` einen Prozess starten kann. */
  readonly pipes: boolean
  /**
   * Setzt den Aufruf zusammen und startet ihn mit stdin und stdout: Wege `pipe` und Wege `run`, die nur die Allowlist
   * erben (bei Claude `claude -p`); ein Grund, wenn er sich nicht zusammensetzen lässt oder der Weg anders startet.
   */
  start(
    path: string,
    request: CallRequest,
    options: AgentCliOptions,
    stdout: (text: string) => void
  ): Promise<ClaudePrintResult | Refused<CliCallReason>>
  /** Führt einen Weg `run`, der die ganze Umgebung erbt, einmal aus; ohne `run` am Port `path-unsupported`. */
  run(path: string, request: CallRequest, options?: AgentRunOptions): Promise<ShellResult | Refused<CliCallReason>>
  /** Der Befehl für die PTY eines Wegs `terminal`. */
  terminal(path: string, request: CallRequest): TerminalCommand | Refused<CliCallReason>
}
