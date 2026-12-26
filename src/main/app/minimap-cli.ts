/**
 * Das Programm `minimap` (agenten-zugriff/16, ADR 0034): ein eigenes schlankes Node-SEA-Programm wie `inbox`
 * (`scripts/package/minimap-cli-*.mjs`). Es kennt den Katalog, die Tür und die Wörter, sonst nichts von der App.
 * Befehle, Flags und Hilfe kommen aus dem Katalog (`shared/agent-api/cli-face.ts`).
 *
 * Ablauf: Hilfe; unbekannter Befehl und Eingabe nach dem Schema (Exitcode 2) ohne Frage an die App; dann die Tür.
 * Ohne laufende App antwortet eine Operation sofort `app-not-running` (Exitcode 5) und startet nichts. Nur
 * `minimap serve` startet den Kern (`minimap-serve.ts`, agenten-zugriff/31), nur `minimap stop` beendet einen
 * (`minimap-stop.ts`, agenten-zugriff/33), und `minimap token` verwaltet seine Client-Tokens (`minimap-token.ts`,
 * agenten-zugriff/35); alle drei stehen nicht im Katalog und zweigen vor `parseCli` ab.
 * Tokens kommen aus `MINIMAP_AGENT_TOKEN` und `MINIMAP_CLIENT_TOKEN`, der Ordner aus `--folder` oder dem
 * Arbeitsordner, die Sprache aus dem System.
 *
 * Nahtstellen für später:
 * - **Ohne App** (`needsApp: false`): `local` beantwortet eine Operation im Programm selbst; der Einstieg gibt heute
 *   keine an, darum geht jede über die Tür und antwortet wie über MCP.
 *
 * Bilder (agenten-zugriff/09): Eine Operation mit Bild verlangt `--out <datei>|-` (`parseCli`). `--out <datei>` schreibt
 * das erste Bild der Antwort in die Datei (relativ zum Arbeitsordner), Text oder Hülle wie sonst auf stdout; `--out -`
 * schreibt die Bytes auf stdout, Text oder Hülle dann auf stderr. Scheitert das Schreiben: `out-failed`. Das Programm
 * schreibt sonst nichts auf die Platte, die App gar nichts.
 *
 * Einen Strom (agenten-zugriff/38) gibt es zeilenweise aus, bis Strg+C (`./minimap-cli-stream.ts`).
 */
import { writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { AGENT_OPERATIONS } from '../../shared/agent-api/catalog'
import {
  CLI_OWN_COMMANDS,
  cliHelp,
  cliLanguage,
  cliOutput,
  cliOwnHelp,
  cliWordsOf,
  parseCli,
  type CliOutput,
  type CliOwnCommand
} from '../../shared/agent-api/cli-face'
import { isStream, type OperationCatalog } from '../../shared/agent-api/define-operation'
import {
  doorReplyOf,
  doorReplyOfAsked,
  doorRequest,
  refusedReply,
  type DoorReply
} from '../../shared/agent-api/door-frames'
import { doorListRequest, offeredIn } from '../../shared/agent-api/door-list'
import type { AgentApiAnswer } from '../../shared/agent-api/mcp-face'
import { presentedToken } from '../../shared/agent-api/caller-tokens'
import { AGENT_DOOR_VARIABLE } from '../../shared/agent-api/server-identity'
import { pathPlatformFor } from '../../shared/path-containment'
import { agentDoorClient, defaultDoorFile } from '../adapters/agent-api-door/client'
import { platform } from '../adapters/platform'
import { tokensFromEnvironment } from '../agent-api'
import type { AgentDoorClient, AgentDoorStreams } from '../ports/agent-api-door'
import { followStream, type StreamOutlet } from './minimap-cli-stream'
import { runServe, type ServeParts } from './minimap-serve'
import { runStop } from './minimap-stop'
import { runToken } from './minimap-token'
import { ownRefusal, terminalRefusal, type Words } from './own-command'
import { readFolders } from './serve-folders'

/** Eine Operation, die das Programm ohne App beantwortet (`needsApp: false`). */
type LocalOperation = (input: unknown, folder: string) => Promise<AgentApiAnswer>

export interface MinimapCliRun {
  /** Die Argumente ohne Programmnamen. */
  argv: readonly string[]
  env: Readonly<Record<string, string | undefined>>
  cwd: string
  /** Die Sprache des Systems (`Intl.DateTimeFormat().resolvedOptions().locale`). */
  locale: string
  /** Ohne: die Tür aus `MINIMAP_AGENT_DOOR` oder der Datei der App. */
  door?: AgentDoorClient & Partial<AgentDoorStreams>
  operations?: OperationCatalog
  local?: Readonly<Record<string, LocalOperation>>
  /** Hängt die Eingabe an einem Terminal (`process.stdin.isTTY`)? Ohne tun `minimap stop` und `minimap token` nichts. */
  interactive?: boolean
  /** Für `minimap serve`, `stop` und `token`; ohne Angabe kennt das Programm sie nicht (`Minimap ecs`). */
  serve?: ServeParts
  /** Wohin ein Strom Zeile für Zeile geht; ohne Angabe kann das Programm keinen abonnieren (`operation-failed`). */
  outlet?: StreamOutlet
  /** Schreibt das Bild an den Ort aus `--out`; ohne Angabe `fs.writeFile`. */
  writeFile?: (path: string, bytes: Uint8Array) => Promise<void>
}

/** Die Tür, die das Programm ohne Angabe fragt. */
function doorOf(env: MinimapCliRun['env']): AgentDoorClient & AgentDoorStreams {
  return agentDoorClient({ address: env[AGENT_DOOR_VARIABLE], file: defaultDoorFile(platform.id, env) })
}

async function askDoor(door: AgentDoorClient, frame: object, longestWaitMs?: number): Promise<DoorReply> {
  return doorReplyOfAsked(await door.ask(frame, { longestWaitMs }))
}

/** So lange wartet die Hilfe auf die App; danach nennt sie den ganzen Katalog. */
const HELP_WITHIN_MS = 5_000

/** Was die Übersicht nennt: die Operationen, die der Aufrufer sieht; ohne Antwort der App alle (agenten-zugriff/24). */
async function offeredOf(
  door: AgentDoorClient,
  tokens: Parameters<typeof doorListRequest>[0],
  operations: OperationCatalog
): Promise<OperationCatalog> {
  const asked = await door.ask(doorListRequest(tokens), { signal: AbortSignal.timeout(HELP_WITHIN_MS) })
  const offered = offeredIn(doorReplyOfAsked(asked))
  return 'reason' in offered ? operations : operations.filter(({ id }) => offered.includes(id))
}

/** Ein eigener Befehl. `minimap token` liest seine Angaben selbst; `serve` nimmt `--folder` und `--help`, `stop` nur `--help`. */
async function ownCommand(
  name: CliOwnCommand,
  { serve, ...run }: MinimapCliRun & { serve: ServeParts },
  words: ReturnType<typeof cliWordsOf>
): Promise<CliOutput> {
  if (name === 'token') return runToken(serve.door, { ...run, platform: pathPlatformFor(platform.id) }, words)
  const rest = run.argv.slice(1)
  if (rest.some((argument) => argument === '--help' || argument === '-h'))
    return { stdout: cliOwnHelp(words, name), stderr: '', exitCode: 0 }
  const folders = readFolders(rest)
  if (!folders || (name === 'stop' && folders.length > 0)) return cliOutput(refusedReply('invalid-input'), false, words)
  if (name === 'serve') return runServe(serve, words, { folders, cwd: run.cwd })
  const refusal = terminalRefusal(run)
  return refusal ? ownRefusal(refusal, words) : runStop(serve, words)
}

type CliRequest = ReturnType<typeof parseCli>
type HelpRequest = Extract<CliRequest, { kind: 'help' }>
type RunRequest = Extract<CliRequest, { kind: 'run' }>

/** Was jeder Weg eines Aufrufs braucht: die Tür, die Tokens, der Katalog und die Wörter. */
interface CliSurroundings {
  door: NonNullable<MinimapCliRun['door']>
  tokens: Parameters<typeof doorListRequest>[0]
  operations: OperationCatalog
  words: Words
}

/** Die Hilfe: zu einem Befehl aus dem Katalog, sonst die Übersicht dessen, was der Aufrufer sieht. */
async function helpOutput(
  { command }: HelpRequest,
  { door, tokens, operations, words }: CliSurroundings,
  ownCommands: Parameters<typeof cliHelp>[3]
): Promise<CliOutput> {
  const listed = command ? operations : await offeredOf(door, tokens, operations)
  return { stdout: cliHelp(listed, words, command, ownCommands), stderr: '', exitCode: 0 }
}

/**
 * Die Wörter zu einer Operation: Wer mit einem Client-Token höchstens „Sehen“ braucht, dem nennt `access-pending` auch
 * `minimap token grant`. „Steuern“ gibt es dort nicht, und in einer Session von Minimap den Befehl nicht. Dort gilt
 * immer ihr Token: Bei einem fremden Ordner nennt `outside-scope` darum kein anderes.
 */
function wordsOf(operation: RunRequest['command']['operation'], { tokens, words }: CliSurroundings): Words {
  if (presentedToken(tokens.agent) !== undefined) return { ...words, foreignFolder: words.foreignFolderInSession }
  if (presentedToken(tokens.client) === undefined || operation.access === 'control') return words
  return { ...words, reasons: { ...words.reasons, 'access-pending': words.pendingBelowControl } }
}

/** Führt eine Operation aus: im Programm selbst oder über die Tür, dort als Strom, Bild oder Antwort. */
async function operationOutput(
  run: MinimapCliRun,
  request: RunRequest,
  surroundings: CliSurroundings
): Promise<CliOutput> {
  const { door, tokens, operations } = surroundings
  const { operation } = request.command
  const words = wordsOf(operation, surroundings)
  const { input, json, out } = request
  const folder = resolve(run.cwd, request.folder ?? '.')
  const local = operation.needsApp ? undefined : run.local?.[operation.id]
  if (local) return cliOutput(doorReplyOf(await local(input, folder)), json, words, [], operations)
  const folderNamed = request.folder !== undefined
  const frame = doorRequest({ operation: operation.id, input, tokens, folder, folderNamed })
  if (isStream(operation)) return followStream(door, frame, run.outlet, { json, words, operations })
  const reply = await askDoor(door, frame, operation.longestWaitMs)
  if (out === undefined) return cliOutput(reply, json, words, [], operations)
  const write = run.writeFile ?? ((path: string, bytes: Uint8Array) => writeFile(path, bytes))
  return imageOutput(reply, { out, cwd: run.cwd, json, write }, words)
}

/** Ein Aufruf des Programms: was es ausgibt und mit welchem Exitcode es endet. */
export async function runMinimapCli(run: MinimapCliRun): Promise<CliOutput> {
  const operations = run.operations ?? AGENT_OPERATIONS
  const words = cliWordsOf(cliLanguage(run.env, run.locale))
  const { serve } = run
  const own = serve && CLI_OWN_COMMANDS.find((name) => name === run.argv[0])
  if (own) return ownCommand(own, { ...run, serve }, words)
  const { agentToken, clientToken } = tokensFromEnvironment(run.env)
  const surroundings: CliSurroundings = {
    door: run.door ?? doorOf(run.env),
    tokens: { agent: agentToken, client: clientToken },
    operations,
    words
  }
  const request = parseCli(operations, run.argv)
  if (request.kind === 'help') return helpOutput(request, surroundings, run.serve ? CLI_OWN_COMMANDS : [])
  if (request.kind === 'refused') {
    const fields = 'fields' in request ? request.fields : []
    return cliOutput(refusedReply(request.reason), request.json, words, fields, operations)
  }
  return operationOutput(run, request, surroundings)
}

interface ImageTarget {
  out: string
  cwd: string
  json: boolean
  write: (path: string, bytes: Uint8Array) => Promise<void>
}

/** Das erste Bild der Antwort als Bytes; eine Antwort ohne Bild wird `operation-failed`. */
function imageOf(reply: DoorReply): { answer: DoorReply; bytes?: Uint8Array } {
  const image = reply.ok ? reply.images?.[0] : undefined
  if (image) return { answer: reply, bytes: new Uint8Array(Buffer.from(image.data, 'base64')) }
  return { answer: reply.ok ? refusedReply('operation-failed') : reply }
}

async function written(write: ImageTarget['write'], path: string, bytes: Uint8Array): Promise<boolean> {
  try {
    await write(path, bytes)
    return true
  } catch {
    return false
  }
}

/** Die Antwort einer Operation mit Bild: das Bild an den Ort aus `--out`, dazu Text oder Hülle. */
async function imageOutput(
  reply: DoorReply,
  { out, cwd, json, write }: ImageTarget,
  words: Parameters<typeof cliOutput>[2]
): Promise<CliOutput> {
  const { answer, bytes } = imageOf(reply)
  if (out === '-') {
    const said = cliOutput(answer, json, words)
    return { stdout: bytes ?? '', stderr: `${String(said.stdout)}${said.stderr}`, exitCode: said.exitCode }
  }
  if (!bytes || (await written(write, resolve(cwd, out), bytes))) return cliOutput(answer, json, words)
  return cliOutput(refusedReply('out-failed'), json, words)
}
