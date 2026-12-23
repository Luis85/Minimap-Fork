/**
 * Naht „Agenten-CLI“ (cli-aufrufe/02, ADR 0045): startet einen fertigen Aufruf aus dem Startdienst
 * (`src/main/cli-calls/`). Umgesetzt in `adapters/platform/agent-cli.ts` über `ClaudeProcess`: Pipes mit der Allowlist
 * über `printClaude`, einmal ausgeführt mit der Umgebung der Plattform über `runClaude`, der Befehl für die PTY über
 * `claudeTerminal` (cli-aufrufe/03). Das Programm finden `AgentPrograms` (Adapter) und `ProgramLookup` im Startdienst
 * (cli-aufrufe/07): ein Pfad je Anbieter, gewählt oder automatisch.
 */
import type { Refused } from '../../shared/file-problem'
import type { ProgramProvider } from '../../shared/cli-calls/providers'
import type {
  CallPlan,
  CallRequest,
  CallValues,
  ChosenProfile,
  CliCallReason,
  PathOverrides
} from '../../shared/cli-calls/types'
import type { SessionId } from '../../shared/brands'
import type { ShellResult } from '../../shared/claude/claude-cli'
import type { TerminalCommand } from './agent-provider'

/**
 * Ein gefundenes Programm. `shell`: `claude` ist in der Login-Shell kein Programm, sondern etwa ein Alias oder eine
 * Funktion (ADR 0007); dann startet die Plattform über die Shell, und `file` ist nur der Name.
 */
export interface FoundProgram {
  file: string
  shell?: string
}

/**
 * Kein Programm gefunden, oder der gewählte Pfad ist kein passendes (Spec „Gründe“). Eines, das nur nicht antwortet,
 * ist keines von beiden: Der Start versucht es.
 */
export type ProgramReason = Extract<CliCallReason, 'program-missing' | 'program-incompatible'>

/**
 * Das Programm eines Anbieters für jeden seiner Wege (`ProgramLookup.locate` im Startdienst): gewählt und geprüft,
 * sonst automatisch gefunden. So bekommen es die Adapter vom Zusammenbau.
 */
export type LocateProgram = (
  provider: ProgramProvider,
  search?: ProgramSearch
) => Promise<FoundProgram | Refused<ProgramReason>>

/** `fresh`: neu suchen statt das Gemerkte zu nehmen (Start der App, „Erneut prüfen“, Zurücksetzen). */
export interface ProgramSearch {
  fresh?: boolean
}

/**
 * Die Programmsuche, wie ein Start sie braucht (`ProgramLookup`, cli-aufrufe/48). Der gewählte Pfad steht nur dort;
 * kein Adapter hält einen zweiten.
 */
export interface CallPrograms {
  locate: LocateProgram
  /** Der gewählte Pfad, ungeprüft; `undefined`: automatisch. */
  chosen(provider: ProgramProvider): string | undefined
  /**
   * Das Programm mit seiner Version, gemerkt je Stand der Datei und Abweichungen der Probe (cli-aufrufe/49), höchstens
   * fünf Minuten. Wer beides braucht, fragt nur hier.
   */
  version(provider: ProgramProvider): Promise<ProgramVersion>
  /** Die Hilfe der CLI für einen Weg (Q9), gemerkt wie die Version; `undefined`: nicht lesbar, also „nicht prüfbar“. */
  help(path: string): Promise<string | undefined>
}

/**
 * Programm und Version, oder warum nicht; `file` nennt auch dann das Programm, wenn eines da ist, und ein zu altes seine
 * Version. `unsupported`: `claude` ist nur ein Alias oder eine Funktion der Login-Shell (ADR 0007). `unanswered`: Die
 * Probe lief nicht durch, also ist offen, ob es das passende Programm ist; das nächste Mal fragt sie neu.
 */
export type ProgramVersion =
  | { file: string; version: string }
  | (Refused<ProgramReason | 'unanswered'> & { file?: string; version?: string })
  | (Refused<'unsupported'> & { file?: string; version?: string })

/** Die Programmsuche je Anbieter (cli-aufrufe/07), umgesetzt in `adapters/agent-programs/`. */
export interface AgentPrograms {
  /**
   * Die automatische Suche, eine reine Abfrage (cli-aufrufe/48): Claude über die Plattform (Login-Shell, `claude.exe`
   * vor `.cmd`), die sich den Fund bis zu einer Suche mit `fresh` merkt; Codex und `agy` in ihren Ordnern. Den
   * gewählten Pfad kennt nur `ProgramLookup`.
   */
  find(provider: ProgramProvider, search?: ProgramSearch): Promise<FoundProgram | undefined>
  /**
   * Die Ausgabe von `--version` aus der Probe des Katalogs, mit den gespeicherten Abweichungen ihres Wegs
   * (`probe` der Tabelle); `undefined`, wenn das Programm nicht lief.
   */
  version(provider: ProgramProvider, file: string, overrides?: PathOverrides): Promise<string | undefined>
  /**
   * Die Ausgabe von `--help` aus der Probe des Katalogs für einen Weg (bei Codex die Hilfe seines Unterbefehls, Q14),
   * mit den gespeicherten Abweichungen der Probe; `undefined`, wenn das Programm nicht lief (cli-aufrufe/10).
   */
  help(provider: ProgramProvider, file: string, path: string, overrides?: PathOverrides): Promise<string | undefined>
  /** Der Stand der Datei, damit eine Prüfung nur nach einer Änderung neu läuft; `undefined`: keine Datei. */
  identity(file: string): Promise<string | undefined>
}

/** Wie ein Aufruf über Pipes läuft; Eingabe und Variablen kommen aus dem Aufruf. */
export interface AgentCliOptions {
  /** Vor dem ersten Byte auf stdin muss die schreibende CLI ihre Belegung nachweisen.
   * Nur das Ende des Kindes bestätigt die Freigabe, nicht der Verlust des Workers. */
  beforeInput?: (pid: number | undefined, exited: Promise<void>) => Promise<boolean>
  inboxTurn?: string | undefined
  cwd?: string | undefined
  /** Die Session dieses Turns (Claude nativ): Daran bindet der Zusammenbau ihr Token je Session (agenten-zugriff/15). */
  agentSession?: SessionId | undefined
  /** Hält stdin nach der ersten Eingabe offen. Eine Zeile enthält ihr Zeilenende, null schließt.
   * true heißt zur Übertragung angenommen, nicht von der CLI bestätigt. */
  onInput?: (write: (line: string | null) => boolean) => void
  deadline: number
  signal: AbortSignal
}

export type AgentCliResult =
  | { exitCode: number; stderr: string }
  | Refused<'not-installed' | 'unsupported' | 'canceled' | 'timeout' | 'failed' | 'unclear'>

/** Wie ein Aufruf mit der Umgebung der Plattform einmal läuft; `timing` misst die Teile des Starts. */
export interface AgentRunOptions {
  cwd?: string
  timing?: string
}

/**
 * Ein vorbereiteter Aufruf (`CliCalls.prepare`, cli-aufrufe/52): Wer startet, nimmt Programm, Argumente, Umgebung und
 * Eingabe von hier und setzt nichts selbst zusammen.
 */
export interface PreparedCall extends CallPlan {
  /** Das Programm aus der Programmsuche. Fehlt es, startet die Plattform das gefundene (nur Claude, ADR 0007). */
  readonly program?: string
  /**
   * Die ganze Umgebung des Prozesses. Bei Claude ohne die Grundumgebung: Die legt die Plattform beim Start darunter,
   * weil sie sie zusammen mit dem Programm auflöst (ADR 0007).
   */
  readonly environment: Readonly<Record<string, string>>
}

export interface AgentCli {
  /** Ob der Port über Pipes starten kann (bei Claude `printClaude`); fehlt es, kann er es. */
  readonly pipes?: boolean
  /** Startet `plan` mit stdin und stdout; ein Exit-Code ungleich 0 ist ein Ergebnis. */
  spawn(
    plan: PreparedCall,
    options: AgentCliOptions,
    stdout: (text: string) => void
  ): Promise<AgentCliResult | Refused<ProgramReason>>
  /** Führt `plan` einmal mit der Umgebung der Plattform aus; scheitert der Start, wirft es wie `runClaude`. */
  run?(plan: PreparedCall, options?: AgentRunOptions): Promise<ShellResult>
  /** Der Befehl für die PTY; die PTY bleibt beim Terminal-Vertrag (ADR 0026). */
  terminal?(plan: PreparedCall): TerminalCommand
}

/** Der Startdienst, wie ein Anbieter ihn sieht; der Zusammenbau gibt ihn dem Anbieter. */
export interface CliCalls {
  /** Ob `start` einen Prozess starten kann. */
  readonly pipes: boolean
  /** Die Programmsuche dieses Diensts: Version und Hilfe für die Prüfungen eines Adapters (cli-aufrufe/49). */
  readonly programs: CallPrograms
  /**
   * Die wirksame Abbildung eines Profils mit den gespeicherten Abweichungen (cli-aufrufe/29), wie der nächste Start
   * sie nimmt; für die Prüfungen eines Adapters (Modus und Werkzeuge im `init`). `undefined` wie `profileValues`.
   */
  profile(path: string, chosen: ChosenProfile): CallValues | undefined
  /** Die gespeicherten Abweichungen eines Wegs, wie der nächste Start sie nimmt; für die Pflichtliste von `--help`. */
  overrides(path: string): PathOverrides
  /**
   * Bereitet den Aufruf eines Wegs vor (cli-aufrufe/52): Abweichungen, Vorlagenvariablen aus dem Startordner `cwd`,
   * Prüfung gegen die Hilfe, Zusammensetzen, Programm und Umgebung; oder der Grund, aus dem nichts startet. Für die
   * Adapter, die selbst starten; `start` und `run` gehen über dieselbe Vorbereitung.
   */
  prepare(path: string, request: CallRequest, cwd?: string): Promise<PreparedCall | Refused<CliCallReason>>
  /**
   * Bereitet den Aufruf vor und startet ihn mit stdin und stdout: Wege `pipe` und Wege `run`, die nur die Allowlist
   * erben (bei Claude `claude -p`); ein Grund, wenn er sich nicht zusammensetzen lässt oder der Weg anders startet.
   */
  start(
    path: string,
    request: CallRequest,
    options: AgentCliOptions,
    stdout: (text: string) => void
  ): Promise<AgentCliResult | Refused<CliCallReason>>
  /** Führt einen Weg `run`, der die ganze Umgebung erbt, einmal aus; ohne `run` am Port `path-unsupported`. */
  run(path: string, request: CallRequest, options?: AgentRunOptions): Promise<ShellResult | Refused<CliCallReason>>
  /** Der Befehl für die PTY aus einem vorbereiteten Aufruf eines Wegs `terminal`; ohne Warten. */
  terminal(plan: PreparedCall): TerminalCommand | Refused<CliCallReason>
}
