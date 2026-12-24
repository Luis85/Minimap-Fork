/**
 * Was ein Agenten-Turn ohne Aufsicht im Arbeitsordner nie ändert (agent-inbox/61): Dateien, die Git, ein Editor oder ein
 * Agent später ausführt oder als eigene Regel liest. Claude Code fragt davor auch mit `acceptEdits`; hier fragt niemand.
 */
import type { AbsolutePath, EntryPath } from '../../shared/brands'
import type { EnvironmentFiles } from '../ports/environment-files'
import { parentEntry, targetEntry } from './paths'

const FOLDERS = new Set(['.git', '.claude', '.codex', '.agents', '.gemini', '.vscode', '.idea', '.husky'])
const FILES = new Set(['.gitconfig', '.gitmodules', '.mcp.json', '.claude.json', '.ripgreprc'])

/** Ein Name, wie Windows ihn öffnet: ohne Groß und klein, ohne Punkte und Leerzeichen am Ende, ohne Datenstrom. */
const plainName = (name: string) =>
  name
    .toLowerCase()
    .replace(/:.*$/, '')
    .replace(/[. ]+$/, '')

/** Der Anfang des Kurznamens, unter dem Windows einen langen Namen auch öffnet: `.git` ist auch `GIT~1`. */
const shortStart = (name: string) => name.replace(/^\./, '').replace(/\..*$/, '').slice(0, 6)
const SHORT = new Set([...FOLDERS, ...FILES].map(shortStart))
const isShort = (name: string) => /~\d/.test(name) && SHORT.has(name.replace(/~\d.*$/, ''))

function isProtected(entry: string): boolean {
  const names = entry.split('/').map(plainName)
  return names.some((name) => FOLDERS.has(name) || isShort(name)) || FILES.has(names.at(-1) ?? '')
}

/** Ob `entry` geschützt ist, wie genannt oder am Ziel seiner Verweise. */
export async function isProtectedEntry(
  files: Pick<EnvironmentFiles, 'resolve'>,
  folder: AbsolutePath,
  entry: EntryPath
): Promise<boolean> {
  if (isProtected(entry)) return true
  const found = await files.resolve(folder, entry)
  // Fehlt schon der Ordner darüber, entscheidet der nächste, den es gibt: Er kann hinter einem Verweis geschützt sein.
  if (found.kind === 'unreachable' && found.reason === 'missing' && entry.includes('/'))
    return isProtectedEntry(files, folder, parentEntry(entry))
  if (found.kind !== 'entry' && found.kind !== 'absent') return false
  const target = targetEntry(folder, found.kind === 'entry' ? found.target : found.path)
  return target !== undefined && isProtected(target)
}
