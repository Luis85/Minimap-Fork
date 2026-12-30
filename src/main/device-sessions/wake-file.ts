/**
 * Eine Datei des Projekts, deren Änderung einen Chat weckt (remote-control/124, 138). Eigene Änderungen erkennt Minimap
 * daran, dass im Chat gerade ein Werkzeug diese Datei schreibt oder ein Befehl sie nennt.
 */
import { createHash } from 'node:crypto'
import { basename, dirname, join, resolve } from 'node:path'
import { childEntry, ROOT_ENTRY, type AbsolutePath } from '../../shared/brands'
import type { NativeEvent } from '../../shared/sessions/native-session'
import { agentView } from '../ports/data-folder'
import type { Disposable } from '../ports/disposable'
import type { FileWatch } from '../ports/file-watcher'
import type { NativeItem, RemoteSources } from './sources'

/** So lange nach dem Ende eines Werkzeugs gilt eine Änderung noch als seine: Der Wächter meldet sie etwas später. */
const TAIL_MS = 1_000

export type ToolEvent = Extract<NativeEvent, { kind: 'tool' }>['tool']

/** Die laufenden und eben beendeten Werkzeuge eines Chats, die `concerns` auswählt. */
export function recentTools(concerns: (tool: ToolEvent) => boolean, tailMs = TAIL_MS) {
  const tools = new Map<string, { tool: ToolEvent; tail?: ReturnType<typeof setTimeout> }>()
  return {
    note(tool: ToolEvent): void {
      const known = tools.get(tool.actionId)
      if (!known && !concerns(tool)) return
      clearTimeout(known?.tail)
      const tail = tool.status === 'running' ? {} : { tail: setTimeout(() => tools.delete(tool.actionId), tailMs) }
      tools.set(tool.actionId, { tool: { ...known?.tool, ...tool }, ...tail })
    },
    all: (): ToolEvent[] => [...tools.values()].map(({ tool }) => tool),
    dispose: (): void => tools.forEach(({ tail }) => clearTimeout(tail))
  }
}

/** Der Pfad ab dem Projekt; ein vollständiger darf auch genannt sein. */
export function withinProject(root: AbsolutePath, file: string): string | undefined {
  const inside = file.startsWith(root + '/') ? file.slice(root.length + 1) : file
  const parts = inside.split('/').filter((part) => part && part !== '.')
  return !parts.length || inside.startsWith('/') || parts.includes('..') ? undefined : parts.join('/')
}

/**
 * Ein Kennzeichen des Inhalts; nichts, wenn die Datei fehlt, kein Text ist oder in Minimaps Datenordner liegt: Geweckt
 * wird ein Agent, und der erfährt von dort auch keine Änderung (agenten-zugriff/65).
 */
export async function markOf(
  files: RemoteSources['files'],
  root: AbsolutePath,
  file: string
): Promise<string | undefined> {
  const entry = childEntry(ROOT_ENTRY, ...file.split('/'))
  if (!entry) return undefined
  const read = await agentView(files).readText(root, entry)
  return 'reason' in read ? undefined : createHash('sha256').update(read.text).digest('hex')
}

export interface FollowedFile extends Disposable {
  note(tool: ToolEvent): void
}

/** `changed`: Jemand anderes änderte sie. `own`: der Chat selbst. */
export function followFile(
  { entry }: NativeItem,
  file: string,
  watcher: RemoteSources['watcher'],
  { changed, own }: { changed(): void; own(): void }
): FollowedFile {
  const path = join(entry.environment, file)
  const name = basename(path)
  const tools = recentTools(
    ({ action, target, cwd }) =>
      target !== undefined &&
      ((action === 'command' && target.includes(name)) ||
        (action === 'file' && resolve(cwd ?? entry.cwd, target) === path))
  )
  const watch: FileWatch = watcher.watch(
    dirname(path),
    { depth: 0, keep: [{ depth: 0, name }] },
    (event) => {
      if (event.kind === 'error') return
      if (event.kind === 'touched' && tools.all().length) own()
      else changed()
    },
    { environment: entry.environment, owner: undefined }
  )
  return {
    note: tools.note,
    dispose() {
      tools.dispose()
      watch.close()
    }
  }
}
