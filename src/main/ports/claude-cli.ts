/**
 * Naht „Claude-CLI“: was die App von `claude` will, und was der Adapter dafür
 * von der Plattform braucht. Umgesetzt in `adapters/claude-cli/`.
 */
import type { SessionId } from '../../shared/brands'
import type { AttachId, ListedAgent, ShellResult } from '../../shared/claude/claude-cli'
import type { AgentCliOptions, AgentCliResult } from './agent-cli'
import type { Failure } from '../../shared/failure'
import type { AgentSessions, SessionListingOptions, TerminalCommand } from './agent-provider'

export type { Backgrounded, TerminalCommand } from './agent-provider'

// Die Formen der Ein- und Ausgabe gehören zum Session-Modell der App.
export type { AttachId, ListedAgent, ShellResult, StartInput } from '../../shared/claude/claude-cli'

interface ClaudeRunOptions {
  cwd?: string
  /** Unter diesem Namen misst die Plattform, wo sie es kann, die Teile des Starts. */
  timing?: string
  /** Kommt zu den Variablen dazu, mit denen die Plattform `claude` startet (worktree-management/07). */
  env?: Readonly<Record<string, string>> | undefined
}

export interface ClaudePrintOptions extends AgentCliOptions {
  /** Kommt nach dem Filter zu den Variablen, mit denen die Plattform `claude -p` startet (mcp-server/03, Q9). */
  env?: Readonly<Record<string, string>> | undefined
  stdin: string
}

/** Wie `claude` als Prozess läuft. Das stellt die Plattform. */
export interface ClaudeProcess {
  /** Führt Claude Code mit einzelnen Argumenten aus. Ein Exit-Code ungleich 0 ist ein Ergebnis. */
  runClaude(args: readonly string[], options?: ClaudeRunOptions): Promise<ShellResult>
  /** Nur die direkt aufgelöste CLI. Die Plattform begrenzt die Laufzeit und filtert die Umgebung. */
  printClaude?(
    args: readonly string[],
    options: ClaudePrintOptions,
    stdout: (text: string) => void
  ): Promise<AgentCliResult>
  /** Wie Claude Code in einem Terminal läuft. */
  claudeTerminal(args: readonly string[]): TerminalCommand
}

export interface ClaudeCli extends Pick<AgentSessions, 'startInBackground' | 'resumeInBackground' | 'noteStarted'> {
  /** `claude agents --json` ungelesen, für die Prüfung beim Start. */
  probeList(): Promise<ShellResult>
  /** `claude attach --help` ungelesen, für die Prüfung beim Start. */
  probeAttach(): Promise<ShellResult>
  /** `claude --version`: die Nummer, oder `undefined`, wenn sie sich nicht lesen ließ. Fragt kein Modell an. */
  version(): Promise<string | undefined>
  /**
   * Die laufenden Sessions; mit `includeStopped` auch gestoppte im Hintergrund.
   * `onUnreadable` hört die Zahl der Einträge, die sich nicht lesen ließen.
   */
  listAgents(options?: SessionListingOptions): Promise<ListedAgent[]>
  /**
   * Die Zugangsprüfung des Kontos vor einem Start, der nicht über `startInBackground` läuft (mehrere-konten/04):
   * `claude attach`, das eine gestoppte Session weckt. Ein Fehler heißt: nicht starten.
   */
  checkStart?(path: string, cwd: string, sessionId?: SessionId): Promise<Failure | undefined>
  stop(attachId: AttachId): Promise<ShellResult>
  remove(attachId: AttachId): Promise<ShellResult>
}
