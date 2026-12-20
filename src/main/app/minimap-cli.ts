/**
 * Das Programm `minimap` (agenten-zugriff/16, ADR 0034): ein eigenes schlankes Node-SEA-Programm wie `inbox`
 * (`scripts/package/minimap-cli-*.mjs`). Es kennt den Katalog, die Tür und die Wörter, sonst nichts von der App.
 * Befehle, Flags und Hilfe kommen aus dem Katalog (`shared/agent-api/cli-face.ts`).
 *
 * Ablauf: Hilfe; unbekannter Befehl und Eingabe nach dem Schema (Exitcode 2) ohne Frage an die App; dann die Tür.
 * Ohne laufende App antwortet eine Operation sofort `app-not-running` (Exitcode 5); das Programm startet die App nie.
 * Tokens kommen aus `MINIMAP_AGENT_TOKEN` und `MINIMAP_CLIENT_TOKEN`, der Ordner aus `--folder` oder dem
 * Arbeitsordner, die Sprache aus dem System.
 *
 * Nahtstellen für später:
 * - **Ohne App** (`needsApp: false`): `local` beantwortet eine Operation im Programm selbst; heute gibt es keine
 *   solche, darum geht jede über die Tür.
 * - **Bilder** (`--out <datei>|-`, Ticket 09): `parseCli` liest `--out` schon; bis `view.capture` es schreibt, ist es
 *   `invalid-input`.
 */
import { resolve } from 'node:path'
import * as v from 'valibot'
import { AGENT_OPERATIONS } from '../../shared/agent-api/catalog'
import { cliHelp, cliLanguage, cliOutput, parseCli, type CliOutput } from '../../shared/agent-api/cli-face'
import type { OperationCatalog } from '../../shared/agent-api/define-operation'
import {
  AGENT_DOOR_VARIABLE,
  doorReplyOf,
  doorReplySchema,
  doorRequest,
  refusedReply,
  type DoorReply
} from '../../shared/agent-api/door-frames'
import type { AgentApiAnswer } from '../../shared/agent-api/mcp-face'
import { messagesFor } from '../../shared/i18n'
import { agentDoorClient, defaultDoorFile } from '../adapters/agent-api-door/client'
import { platform } from '../adapters/platform'
import { tokensFromEnvironment } from '../agent-api'
import type { AgentDoorClient } from '../ports/agent-api-door'

/** Eine Operation, die das Programm ohne App beantwortet (`needsApp: false`). */
export type LocalOperation = (input: unknown, folder: string) => Promise<AgentApiAnswer>

export interface MinimapCliRun {
  /** Die Argumente ohne Programmnamen. */
  argv: readonly string[]
  env: Readonly<Record<string, string | undefined>>
  cwd: string
  /** Die Sprache des Systems (`Intl.DateTimeFormat().resolvedOptions().locale`). */
  locale: string
  /** Ohne: die Tür aus `MINIMAP_AGENT_DOOR` oder der Datei der App. */
  door?: AgentDoorClient
  operations?: OperationCatalog
  local?: Readonly<Record<string, LocalOperation>>
}

/** Die Tür, die das Programm ohne Angabe fragt. */
function doorOf(env: MinimapCliRun['env']): AgentDoorClient {
  return agentDoorClient({ address: env[AGENT_DOOR_VARIABLE], file: defaultDoorFile(platform.id, env) })
}

async function askDoor(door: AgentDoorClient, frame: object): Promise<DoorReply> {
  const asked = await door.ask(frame)
  if ('reason' in asked)
    return refusedReply(asked.reason === 'app-not-running' ? 'app-not-running' : 'operation-failed')
  const reply = v.safeParse(doorReplySchema, asked.reply)
  return reply.success ? reply.output : refusedReply('operation-failed')
}

/** Ein Aufruf des Programms: was es ausgibt und mit welchem Exitcode es endet. */
export async function runMinimapCli(run: MinimapCliRun): Promise<CliOutput> {
  const operations = run.operations ?? AGENT_OPERATIONS
  const words = messagesFor(cliLanguage(run.env, run.locale)).agentCli
  const request = parseCli(operations, run.argv)
  if (request.kind === 'help') {
    return { stdout: cliHelp(operations, words, request.command), stderr: '', exitCode: 0 }
  }
  if (request.kind === 'refused') return cliOutput(refusedReply(request.reason), request.json, words)
  // Ticket 09: `--out` schreibt das Bild von `view.capture`; bis dahin nimmt keine Operation es an.
  if (request.out !== undefined) return cliOutput(refusedReply('invalid-input'), request.json, words)
  const { operation } = request.command
  const folder = resolve(run.cwd, request.folder ?? '.')
  const local = operation.needsApp ? undefined : run.local?.[operation.id]
  if (local) return cliOutput(doorReplyOf(await local(request.input, folder)), request.json, words)
  const tokens = tokensFromEnvironment(run.env)
  const frame = doorRequest({
    operation: operation.id,
    input: request.input,
    tokens: { agent: tokens.agentToken, client: tokens.clientToken },
    folder
  })
  return cliOutput(await askDoor(run.door ?? doorOf(run.env), frame), request.json, words)
}
