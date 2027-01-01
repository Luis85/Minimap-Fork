/**
 * `minimap serve --folder <Ordner>`, mehrfach möglich (agenten-zugriff/47, E80): die CLI liest und prüft die Ordner, und
 * der Kern bekommt sie als `--folder=<kanonischer Pfad>`. Ein Argument je Ordner und immer ein voller Pfad: So hält
 * Electron keinen Ordner für einen eigenen Schalter.
 */
import { constants } from 'node:fs'
import { access, realpath, stat } from 'node:fs/promises'
import { resolve } from 'node:path'
import { doorReplyOfAsked } from '../../shared/agent-api/door-frames'
import { doorFoldersRequest, openFoldersIn } from '../../shared/agent-api/door-list'
import type { AgentDoorClient } from '../ports/agent-api-door'

const FLAG = '--folder'
const GIVEN = `${FLAG}=`

/** `--remote` und `--pair` für den Kern (remote-control/85). */
const REMOTE_ARGUMENT = '--serve-remote'
const PAIR_ARGUMENT = '--serve-pair'

/** Die Freigabe am Terminal; `pair`: gleich eine Einladung öffnen. */
export interface RemoteChoice {
  pair: boolean
  /** Der Kern gibt trotzdem nichts frei: Eine Session von Minimap hat ihn gestartet (ADR 0063). */
  refused?: 'session-token' | undefined
}

export interface ServeChoice {
  /** Wie der Nutzer sie nennt. */
  folders: readonly string[]
  remote?: RemoteChoice | undefined
}

/** Der Ordner, den `argument` nennt, bei `--folder` steht er in `next`. */
function folderIn(argument: string, next: string | undefined): string | undefined {
  if (argument.startsWith(GIVEN)) return argument.slice(GIVEN.length)
  // Wie bei jedem Flag der CLI: `--folder --json` nennt keinen Ordner.
  return argument === FLAG && !next?.startsWith('--') ? next : undefined
}

/**
 * Was hinter `serve` steht; `undefined`, wenn dort etwas anderes oder kein Wert steht. `--pair` verlangt
 * `--remote`; ohne Ordner öffnet `--remote` die zuletzt offenen Projekte.
 */
export function readServeChoice(argv: readonly string[]): ServeChoice | undefined {
  const folders: string[] = []
  const flags = new Set<string>()
  for (let at = 0; at < argv.length; at += 1) {
    const argument = argv[at] ?? ''
    if (argument === '--remote' || argument === '--pair') {
      flags.add(argument)
      continue
    }
    const folder = folderIn(argument, argv[at + 1])
    if (!folder) return undefined
    folders.push(folder)
    // Bei `--folder <Ordner>` ist auch das nächste gelesen.
    if (argument === FLAG) at += 1
  }
  const pair = flags.has('--pair')
  if (!flags.has('--remote')) return pair ? undefined : { folders }
  return { folders, remote: { pair } }
}

/**
 * Der Ordner in kanonischer Form, wenn ihn der Kern öffnen kann: dieselbe Prüfung wie beim Öffnen
 * (`open-environment.ts`). Ein Import von dort brächte Fenster und Wächter in das Programm der CLI, und es startete nicht.
 */
async function openable(folder: string): Promise<string | undefined> {
  try {
    const path = await realpath(folder)
    await access(path, constants.R_OK | constants.X_OK)
    return (await stat(path)).isDirectory() ? path : undefined
  } catch {
    return undefined
  }
}

/** Jeder Ordner in kanonischer Form, oder unter `missing` jeder, der sich nicht öffnen lässt, mit vollem Pfad. */
export async function openableFolders(
  given: readonly string[],
  cwd: string
): Promise<{ folders: readonly string[] } | { missing: readonly string[] }> {
  const named = [...new Set(given.map((folder) => resolve(cwd, folder)))]
  const found = await Promise.all(named.map(openable))
  const missing = named.filter((_, at) => found[at] === undefined)
  return missing.length > 0 ? { missing } : { folders: [...new Set(found.filter((folder) => folder !== undefined))] }
}

/** Welche dieser Ordner hat der Kern hinter der Tür schon offen? Keiner, wenn er es nicht sagt. */
export async function openFolders(
  door: AgentDoorClient,
  folders: readonly string[],
  withinMs: number
): Promise<readonly string[]> {
  if (folders.length === 0) return []
  const asked = await door.ask(doorFoldersRequest(folders), { signal: AbortSignal.timeout(withinMs) })
  return openFoldersIn(doorReplyOfAsked(asked))
}

/** Die Argumente für das Programm der App; die Ordner sind schon geprüft. */
export const serveArguments = ({ folders, remote }: ServeChoice): string[] => [
  ...folders.map((folder) => `${GIVEN}${folder}`),
  ...(remote ? [REMOTE_ARGUMENT] : []),
  ...(remote?.pair ? [PAIR_ARGUMENT] : [])
]

/** Die Ordner aus den Argumenten, mit denen die CLI den Kern startete. */
export const foldersFrom = (args: readonly string[]): string[] =>
  args.filter((argument) => argument.startsWith(GIVEN)).map((argument) => argument.slice(GIVEN.length))

/** Ebenso `--remote` und `--pair`. */
export const remoteFrom = (args: readonly string[]): RemoteChoice | undefined =>
  args.includes(REMOTE_ARGUMENT) ? { pair: args.includes(PAIR_ARGUMENT) } : undefined
