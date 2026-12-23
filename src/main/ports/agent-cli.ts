/**
 * Naht „Agenten-CLI“ (cli-aufrufe/02, ADR 0045): startet einen fertigen Aufruf aus dem Startdienst
 * (`src/main/cli-calls/`). Umgesetzt in `adapters/platform/agent-cli.ts` über `ClaudeProcess`: Pipes mit der Allowlist
 * über `printClaude`, einmal ausgeführt mit der Umgebung der Plattform über `runClaude`, der Befehl für die PTY über
 * `claudeTerminal` (cli-aufrufe/03). Das Programm finden `AgentPrograms` (Adapter) und `ProgramLookup` im Startdienst
 * (cli-aufrufe/07): ein Pfad je Anbieter, gewählt oder automatisch.
 */
import type { Refused } from '../../shared/file-problem'
import type { ProgramProvider } from '../../shared/cli-calls/overrides'
import type {
  AccountStop,
  CallRefusal,
  CallPlan,
  CallRequest,
  CallValues,
  ChosenProfile,
  CliCallReason,
  PathOverrides
} from '../../shared/cli-calls/types'
import type { Account } from '../../shared/accounts/account'
import type { Failure } from '../../shared/failure'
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

/** Kein Programm gefunden, oder der gewählte Pfad ist kein passendes (Spec „Gründe“). */
export type ProgramReason = Extract<CliCallReason, 'program-missing' | 'program-incompatible'>

/**
 * Das Programm eines Anbieters für jeden seiner Wege (`ProgramLookup.locate` im Startdienst): gewählt und geprüft,
 * sonst automatisch gefunden. So bekommen es die Adapter vom Zusammenbau.
 */
export type LocateProgram = (provider: ProgramProvider) => Promise<FoundProgram | Refused<ProgramReason>>

/** Die Programmsuche je Anbieter (cli-aufrufe/07), umgesetzt in `adapters/agent-programs/`. */
export interface AgentPrograms {
  /**
   * Ohne `chosen` sucht sie automatisch, jedes Mal neu (Start der App, „Erneut prüfen“): Claude über die Plattform
   * (Login-Shell, `claude.exe` vor `.cmd`), Codex und `agy` in ihren Ordnern. Mit `chosen` nimmt sie den gewählten Pfad,
   * wenn es ihn als Datei gibt; die Plattform startet Claude danach mit ihm.
   */
  find(provider: ProgramProvider, chosen?: string): Promise<FoundProgram | undefined>
  /**
   * Die Ausgabe von `--version` aus der Probe des Katalogs, mit den gespeicherten Abweichungen ihres Wegs
   * (`PROBE_PATHS`); `undefined`, wenn das Programm nicht lief.
   */
  version(provider: ProgramProvider, file: string, overrides?: PathOverrides): Promise<string | undefined>
  /**
   * Die Ausgabe von `--help` aus der Probe des Katalogs für einen Weg (bei Codex die Hilfe seines Unterbefehls, Q14),
   * mit den gespeicherten Abweichungen der Probe; `undefined`, wenn das Programm nicht lief (cli-aufrufe/10).
   */
  help?(provider: ProgramProvider, file: string, path: string, overrides?: PathOverrides): Promise<string | undefined>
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

export interface AgentCli {
  /** Ob der Port über Pipes starten kann (bei Claude `printClaude`); fehlt es, kann er es. */
  readonly pipes?: boolean
  /** Startet `plan` mit stdin und stdout; ein Exit-Code ungleich 0 ist ein Ergebnis. */
  spawn(plan: CallPlan, options: AgentCliOptions, stdout: (text: string) => void): Promise<AgentCliResult>
  /** Führt `plan` einmal mit der Umgebung der Plattform aus; scheitert der Start, wirft es wie `runClaude`. */
  run?(plan: CallPlan, options?: AgentRunOptions): Promise<ShellResult>
  /** Der Befehl für die PTY; die PTY bleibt beim Terminal-Vertrag (ADR 0026). */
  terminal?(plan: CallPlan): TerminalCommand
}

/** Eine gelesene Anmeldung; ohne `accountId`: abgemeldet, oder die CLI nennt das Konto nicht (API-Zugang, D14). */
export interface AccountLogin {
  accountId?: string
}

/** Ein Start, nach dessen Konto gefragt wird, bevor er läuft (`CliCalls.checkStart`). */
export interface StartCheck {
  path: string
  cwd: string
  /** Ein Lauf ohne Nutzer (Autopilot, Workflow): Er startet abgemeldet nicht, denn niemand kann sich dort anmelden. */
  unattended?: boolean
}

/** Die Konten, wie der Startdienst sie braucht; umgesetzt in `providers/accounts.ts`. */
export interface AccountGate {
  /** Der Konfigurationsordner; `inherited`: das erste Konto, das die Umgebung erbt (D12). */
  accessOf(id: string): { folder: string; inherited: boolean; accountId?: string } | undefined
  admit(id: string, login: AccountLogin | undefined): AccountStop | undefined
  readable(id: string): Readable
}

/**
 * Ob Minimap das Kontingent eines Kontos lesen darf (mehrere-konten/09). Eine Funktion: erst nach dem Blick auf die
 * Anmeldung, die das Register sich dabei merkt; so fragt Minimap dieselbe Anmeldung nicht zweimal.
 */
export type Readable = boolean | ((login: AccountLogin) => boolean)

/** Der Startdienst je Konto (mehrere-konten/04): Er gibt den Ordner bei und prüft den Zugang vor dem Start. */
export interface ClaudeAccounts {
  /** Verbindet das Register der Konten, sobald es steht. */
  bind(gate: AccountGate): void
  calls(calls: CliCalls, id: string): CliCalls
  readable: AccountGate['readable']
  /**
   * Ob der Ordner des Kontos angemeldet ist (mehrere-konten/06), gelesen mit seinem Startdienst `calls`; das Register
   * merkt sich die Kennung. `undefined`: nicht lesbar.
   */
  signIn(calls: CliCalls, id: string): Promise<'signed-in' | 'signed-out' | undefined>
  /** Der Konfigurationsordner eines weiteren Kontos; `undefined`: das erste (D12) oder keins. */
  folderOf(id: string): string | undefined
}

/** Ein weiteres Konto, wie seine Bausteine es brauchen. */
export type AccountPlace = Pick<Account, 'id' | 'folder'>

/** Der Startdienst, wie ein Anbieter ihn sieht; der Zusammenbau gibt ihn dem Anbieter. */
export interface CliCalls {
  /** Ob `start` einen Prozess starten kann. */
  readonly pipes: boolean
  /**
   * Die wirksame Abbildung eines Profils mit den gespeicherten Abweichungen (cli-aufrufe/29), wie der nächste Start
   * sie nimmt; für die Prüfungen eines Adapters (Modus und Werkzeuge im `init`). `undefined` wie `profileValues`.
   */
  profile(path: string, chosen: ChosenProfile): CallValues | undefined
  /** Die gespeicherten Abweichungen eines Wegs, wie der nächste Start sie nimmt; für die Pflichtliste von `--help`. */
  overrides(path: string): PathOverrides
  /**
   * Setzt den Aufruf zusammen und startet ihn mit stdin und stdout: Wege `pipe` und Wege `run`, die nur die Allowlist
   * erben (bei Claude `claude -p`); ein Grund, wenn er sich nicht zusammensetzen lässt oder der Weg anders startet.
   */
  start(
    path: string,
    request: CallRequest,
    options: AgentCliOptions,
    stdout: (text: string) => void
  ): Promise<AgentCliResult | Refused<CallRefusal>>
  /** Führt einen Weg `run`, der die ganze Umgebung erbt, einmal aus; ohne `run` am Port `path-unsupported`. */
  run(path: string, request: CallRequest, options?: AgentRunOptions): Promise<ShellResult | Refused<CallRefusal>>
  /**
   * Fragt vor einem Befehl für die PTY die Hilfe der CLI, wenn der Weg Zusatzargumente hat (zwischengespeichert);
   * `terminal` prüft sie danach gegen sie (`flag-unknown`). Ohne lesbare Hilfe bleibt es „nicht prüfbar“;
   * `undefined`: nichts zu fragen, der Befehl entsteht ohne Warten.
   */
  terminalHelp(path: string): Promise<void> | undefined
  /**
   * Ob das Konto starten darf (mehrere-konten/04, D14), für Wege, die die Anmeldung in der Umgebung ihres Starts selbst
   * lesen (Chat, Turns). Das Register übernimmt die gelesene Kennung; `undefined`: Sie war nicht lesbar, und es ändert
   * nichts. Fehlt es, gehört der Startdienst zu keinem Konto.
   */
  admit?(login: AccountLogin | undefined): AccountStop | undefined
  /** Die Kennungen des Kontos für den Chat: `own` fest je Instanz und Ordner, `known` die zuletzt gelesene, gehasht. */
  accountIds?(): { own: string; known?: string }
  /**
   * Ob das Konto vor einem Start mit der Umgebung der Shell (Terminal, Hintergrund, Autopilot, Wecken) dagegen spricht:
   * entfernt, doppelt eingetragen oder, ohne Nutzer, abgemeldet (D14). Ein Fehler heißt: nicht starten. Ist die
   * Anmeldung nicht lesbar, startet es. Bei nur einem Konto fragt ein Start des Nutzers nichts ab.
   */
  checkStart?(start: StartCheck): Promise<Failure | undefined>
  /** Derselbe Startdienst für ein anderes Konto (mehrere-konten/04); nur einer mit Konto kennt die übrigen. */
  forAccount?(id: string): CliCalls
  /** Der Befehl für die PTY eines Wegs `terminal`. */
  terminal(path: string, request: CallRequest): TerminalCommand | Refused<CallRefusal>
}
