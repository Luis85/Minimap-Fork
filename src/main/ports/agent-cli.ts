/**
 * Naht „Agenten-CLI“ (cli-aufrufe/02, ADR 0045): startet einen fertigen Aufruf aus dem Startdienst
 * (`src/main/cli-calls/`). Umgesetzt in `adapters/platform/agent-cli.ts` über `ClaudeProcess.printClaude`, das das
 * Programm sucht und die Umgebung mit der Allowlist filtert; Programmsuche, `run` und `terminal` folgen mit
 * cli-aufrufe/03 und 07.
 */
import type { Refused } from '../../shared/file-problem'
import type { CallPlan, CallRequest, CliCallReason } from '../../shared/cli-calls/types'
import type { ClaudePrintOptions, ClaudePrintResult } from './claude-cli'

/** Wie ein Aufruf über Pipes läuft; Eingabe und Variablen kommen aus dem Aufruf. */
export type AgentCliOptions = Omit<ClaudePrintOptions, 'stdin' | 'env'>

export interface AgentCli {
  /** Startet `plan` mit stdin und stdout; ein Exit-Code ungleich 0 ist ein Ergebnis. */
  spawn(plan: CallPlan, options: AgentCliOptions, stdout: (text: string) => void): Promise<ClaudePrintResult>
}

/** Der Startdienst, wie ein Anbieter ihn sieht; der Zusammenbau gibt ihn dem Anbieter. */
export interface CliCalls {
  /** Setzt den Aufruf des Wegs zusammen und startet ihn; ein Grund, wenn er sich nicht zusammensetzen lässt. */
  start(
    path: string,
    request: CallRequest,
    options: AgentCliOptions,
    stdout: (text: string) => void
  ): Promise<ClaudePrintResult | Refused<CliCallReason>>
}
