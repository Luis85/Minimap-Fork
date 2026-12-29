/** Startet die GitHub-CLI an festen Orten mit eigener Umgebung und begrenzter Ausgabe. */
import { execFile } from 'node:child_process'
import { statSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, sep } from 'node:path'
import { promisify } from 'node:util'
import * as v from 'valibot'
import type { PrWatchReason } from '../../../shared/pull-request-watch'
import { isRecord } from '../../../shared/util/as-object'
import type { GitHubAsk } from './pr-watch'
/** Ein Aufruf von `gh`; ohne Antwort `undefined`, und `failed` erfährt den Grund, wenn das Programm einen nennt. */
export type GitHubCall = (
  args: string[],
  signal?: AbortSignal,
  failed?: (reason: GitHubFailure) => void
) => Promise<unknown>
export type GitHubFailure = ReturnType<typeof failureReason>
// Nur feste Installationsorte. Das Projekt ist weder Suchpfad noch Arbeitsordner der CLI.
function executable() {
  const paths = ['/usr/local/bin/gh', '/opt/homebrew/bin/gh', '/usr/bin/gh']
  const programFiles = process.env['ProgramFiles']
  if (sep === '\\')
    return programFiles && /^[a-z]:\\/i.test(programFiles) ? join(programFiles, 'GitHub CLI', 'gh.exe') : undefined
  return paths.find((path) => statSync(path, { throwIfNoEntry: false })?.isFile())
}
function cliEnvironment() {
  const env: NodeJS.ProcessEnv = {
    GH_PROMPT_DISABLED: '1',
    GH_NO_UPDATE_NOTIFIER: '1',
    GH_NO_EXTENSION_UPDATE_NOTIFIER: '1',
    GH_ACCESSIBLE_PROMPTER: '0',
    GH_HOST: 'github.com'
  }
  for (const name of [
    'SystemRoot',
    'WINDIR',
    'HOME',
    'USERPROFILE',
    'APPDATA',
    'LOCALAPPDATA',
    'XDG_CONFIG_HOME',
    'GH_CONFIG_DIR',
    'LANG',
    'TMPDIR',
    'TEMP',
    'TMP',
    'DBUS_SESSION_BUS_ADDRESS',
    'XDG_RUNTIME_DIR'
  ])
    env[name] = process.env[name]

  return env
}

export type GhProgram = () => { file: string; before: string[] } | undefined

const installed: GhProgram = () => {
  const file = executable()
  return file ? { file, before: [] } : undefined
}

const strictUtf8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })

/** Auch eine Ablehnung gilt nur bei vollständig lesbarer Antwort. */
function decodeFailure(error: unknown) {
  if (!isRecord(error)) return
  // Ein abgeschnittenes UTF-8-Zeichen darf den Grund für den Abbruch nicht verdecken.
  // Weder stdout noch stderr enthalten dann eine belastbare Antwort.
  if (error['code'] === 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER') {
    error['stdout'] = ''
    error['stderr'] = ''
    return
  }
  if (Buffer.isBuffer(error['stdout'])) error['stdout'] = strictUtf8.decode(error['stdout'])
  if (Buffer.isBuffer(error['stderr'])) error['stderr'] = strictUtf8.decode(error['stderr'])
}

/**
 * Wirft wie `execFile`. Fehlt das gewählte Programm, gibt es keinen zweiten Suchweg.
 * Im strengen UTF-8-Modus führen ungültige Bytes zu einem Fehler.
 */
export async function runGh(
  args: string[],
  signal?: AbortSignal,
  program: GhProgram = installed,
  input?: string,
  decoding: 'utf8' | 'strict-utf8' = 'utf8'
): Promise<string | undefined> {
  const selected = program()
  if (!selected) return
  const running = promisify(execFile)(selected.file, [...selected.before, ...args], {
    cwd: homedir(),
    windowsHide: true,
    env: cliEnvironment(),
    ...(signal && { signal }),
    timeout: 25000,
    maxBuffer: 2 * 1024 * 1024,
    encoding: decoding === 'strict-utf8' ? 'buffer' : 'utf8'
  })
  // Schließt gh die Pipe vorzeitig, kann auch nach dem Start noch EPIPE eintreffen.
  let incomplete = false
  if (input !== undefined)
    running.child.stdin
      ?.on('error', () => {
        incomplete = true
      })
      .end(input)
  try {
    const { stdout } = await running
    if (incomplete) return ''
    return typeof stdout === 'string' ? stdout : strictUtf8.decode(stdout)
  } catch (error) {
    if (decoding === 'strict-utf8') decodeFailure(error)
    throw error
  }
}

/** Authentifizierung und stille Aufträge liefern nur einen Exit-Code, Laufprotokolle reinen Text. */
function response(args: string[], stdout: string): unknown {
  if (args[0] === 'auth' || args.at(-1) === '--silent') return true
  if (args[0] === 'run') return stdout
  return JSON.parse(stdout)
}

export const systemGh: GitHubCall = async (args, signal, failed) => {
  try {
    const stdout = await runGh(args, signal)
    return stdout === undefined ? undefined : response(args, stdout)
  } catch (error) {
    const told = v.safeParse(cliFailure, error)
    failed?.(told.success ? failureReason(told.output) : 'unavailable')
    return undefined
  }
}

/** Was `execFile` zu einem gescheiterten Aufruf nennt. */
export const cliFailure = v.object({
  code: v.fallback(v.unknown(), undefined),
  killed: v.fallback(v.boolean(), false),
  stdout: v.fallback(v.string(), ''),
  stderr: v.fallback(v.string(), '')
})
const OFFLINE =
  /error connecting|could not resolve|no such host|dial tcp|timeout|network is unreachable|connection (refused|reset)|\bEOF\b/i

/** Der Grund aus dem Ende von `gh`; seine Meldungen sind immer englisch, Code 4 heißt „nicht angemeldet“. */
export function failureReason({ code, killed, stderr }: Omit<v.InferOutput<typeof cliFailure>, 'stdout'>) {
  if (/rate limit/i.test(stderr)) return 'rate-limit'
  if (code === 4 || /HTTP 401|gh auth login/i.test(stderr)) return 'signed-out'
  return killed || OFFLINE.test(stderr) ? 'offline' : 'unavailable'
}

/** Wie `failureReason`, aber eine Antwort mit Daten und Fehlern zugleich bleibt eine Antwort. */
export function ghFailure(error: unknown): { value: unknown } | { reason: PrWatchReason } {
  const parsed = v.safeParse(cliFailure, error)
  if (!parsed.success) return { reason: 'unavailable' }
  // GraphQL antwortet mit Daten und Fehlern zugleich; `gh` endet dann mit 1.
  const answer = v.safeParse(
    v.pipe(v.string(), v.parseJson(), v.looseObject({ errors: v.array(v.unknown()) })),
    parsed.output.stdout
  )
  if (answer.success) return { value: answer.output }
  return { reason: failureReason(parsed.output) }
}

/** Wie `systemGh`, aber mit dem Grund, warum es keine Antwort gibt. */
export const askGh: GitHubAsk = async (args) => {
  try {
    const stdout = await runGh(args)
    if (stdout === undefined) return { reason: 'unavailable' }
    const value: unknown = JSON.parse(stdout)
    return { value }
  } catch (error) {
    return ghFailure(error)
  }
}
