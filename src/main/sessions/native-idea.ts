/**
 * Was der Agent einer Idee ohne Rückfrage darf (remote-control/20, Entscheidung 2): Dateien schreiben, und nur in ihrem
 * eigenen Worktree. Befehle und Fragen gehen immer an den Nutzer, ebenso jede Datei außerhalb, auch über einen Verweis,
 * und was Git oder einen Agenten einstellt.
 */
import type { NativeSnapshot } from '../../shared/sessions/native-session'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { NativeEntry } from './native-store'

type Request = Extract<NativeSnapshot, { phase: 'active' }>['pending'][number]

const settings = /^(?:\.git|\.claude|\.claude\.json|\.codex|\.mcp\.json)$/i

/** Ein genannter Pfad relativ zum Arbeitsordner, Zeichen für Zeichen; nichts, wo ein System ihn anders läse. */
function entryOf(cwd: string, path: string): string | undefined {
  if (cwd.startsWith('/') && path.includes('\\')) return undefined
  const relative = [`${cwd}/`, `${cwd}\\`].some((start) => path.startsWith(start)) ? path.slice(cwd.length + 1) : path
  return /^(?:[a-z]:|[\\/])/i.test(relative) ? undefined : relative.replaceAll('\\', '/')
}

export function ideaWrites(entry: NativeEntry, files: Partial<Pick<EnvironmentFiles, 'checkReference'>> | undefined) {
  async function inside(named: string): Promise<boolean> {
    const path = entryOf(entry.cwd, named)
    if (path === undefined || path.split('/').some((part) => settings.test(part))) return false
    return (await files?.checkReference?.(entry.cwd, path)) !== undefined
  }
  return {
    /** Ob die Anfrage überhaupt in Frage kommt; der Hauptordner ist nie ein Ort für eine Idee. */
    concerns: ({ kind, files: changed }: Request): boolean =>
      kind === 'file' && !!changed && !!entry.idea && entry.cwd !== entry.environment,
    async allowed({ files: changed = [] }: Request): Promise<boolean> {
      const checked = await Promise.all(
        changed.flatMap(({ path, previous }) => (previous === undefined ? [path] : [previous, path])).map(inside)
      )
      return checked.length > 0 && checked.every(Boolean)
    }
  }
}
