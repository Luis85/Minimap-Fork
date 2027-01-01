/**
 * Was die eigenen Befehle der CLI teilen (`minimap serve`, `minimap stop`, `minimap token`, ADR 0059): einen Grund als Wort mit seinem
 * Exitcode, und die Prüfung für Befehle, die nur ein Mensch am Terminal geben soll. Die Prüfung läuft im Programm der
 * CLI: Sie hält einen irrenden Agenten auf, keinen Prozess, der selbst an die Tür geht.
 */
import { cliOutput, type CliOutput, type cliWordsOf } from '../../shared/agent-api/cli-face'
import { refusedReply, type DoorReply } from '../../shared/agent-api/door-frames'
import { hasOwnClass, ownExitCode, type OwnReason, type TerminalRefusal } from '../../shared/agent-api/own-commands'
import { presentedToken, tokensFromEnvironment } from '../../shared/agent-api/caller-tokens'

export type Words = ReturnType<typeof cliWordsOf>

/** Steuer- und Formatzeichen eines Namens oder Ordners wären im Terminal Befehle oder drehten die Schreibrichtung um. */
export const shown = (text: string): string => text.replaceAll(/[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]/gu, '\uFFFD')

/** Der Grund als Wort. `errors`: was das Programm der App dazu sagte, etwa dass eine Anzeige fehlt. */
export function ownRefusal(reason: OwnReason, words: Words, errors = ''): CliOutput {
  const { stderr } = cliOutput(refusedReply(reason), false, words)
  const detail = errors.trim()
  return { stdout: '', stderr: detail ? `${stderr}${detail}\n` : stderr, exitCode: ownExitCode(reason) }
}

/** Eine Antwort wie `cliOutput`, nur bekommt auch ein Grund der eigenen Befehle den Exitcode seiner Klasse. */
export function ownOutput(reply: DoorReply, json: boolean, words: Words, fields: readonly string[] = []): CliOutput {
  const said = cliOutput(reply, json, words, fields)
  return !reply.ok && hasOwnClass(reply.reason) ? { ...said, exitCode: ownExitCode(reply.reason) } : said
}

/** Ob in der Umgebung das Token einer Session liegt, die Minimap gestartet hat. */
export const fromSession = (env: Readonly<Record<string, string | undefined>>): boolean =>
  presentedToken(tokensFromEnvironment(env).agentToken) !== undefined

/**
 * Warum der Befehl hier nicht geht: kein interaktives Terminal an der Eingabe, oder in der Umgebung liegt das Token
 * einer Session, die Minimap gestartet hat. Die Ausgabe darf umgeleitet sein.
 */
export function terminalRefusal(run: {
  env: Readonly<Record<string, string | undefined>>
  interactive?: boolean | undefined
}): TerminalRefusal | undefined {
  if (fromSession(run.env)) return 'session-token'
  return run.interactive ? undefined : 'no-terminal'
}
