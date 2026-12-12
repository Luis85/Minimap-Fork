/**
 * Anfragen der Rückmeldungen des Studios (design-studio/15). Es zählt nur die
 * Umgebung des Fensters (S8); geschrieben wird nur hier im Hauptprozess (S2).
 * Nach jedem Schreiben liest der Wächter des Fensters gleich neu.
 */
import type { AbsolutePath } from '../../../shared/brands'
import { studioNotes, type NoteWriteResult } from '../../../shared/contract/studio-notes'
import { changeNote, createNote, createNotesWatch, removeNote, restoreNote } from '../../studio'
import type { Disposable } from '../../ports/disposable'
import type { EnvironmentFiles } from '../../ports/environment-files'
import type { FileWatcher } from '../../ports/file-watcher'
import type { Logger } from '../../ports/logger'
import type { Page } from '../../ports/page'
import type { WindowRegistry } from '../../ports/window-registry'
import type { ScopeOf } from '../../page/window-scope'
import type { AppRouter } from '../sender'

export interface StudioNotesParts {
  files: EnvironmentFiles
  watcher: FileWatcher
  registry: Pick<WindowRegistry, 'environmentOf'>
  scopeOf: ScopeOf
  log: Pick<Logger, 'error'>
  /** Die Uhr beim Anlegen; im Test fest. */
  now?: () => Date
  /** Wartet zwischen zwei Leseversuchen; im Test sofort. */
  wait?: (ms: number) => Promise<void>
}

export function routeStudioNotes(router: AppRouter, parts: StudioNotesParts): Disposable {
  const { files, registry } = parts
  const watch = createNotesWatch({
    files,
    watcher: parts.watcher,
    scopeOf: parts.scopeOf,
    log: parts.log,
    ...(parts.wait && { wait: parts.wait })
  })
  const now = parts.now ?? (() => new Date())

  /** Schreibt in der Umgebung des Fensters und liest danach gleich neu. */
  async function write(
    sender: Page,
    action: (environment: AbsolutePath) => Promise<NoteWriteResult>
  ): Promise<NoteWriteResult> {
    const environment = registry.environmentOf(sender)?.path
    if (!environment) return { reason: 'no-environment' }
    const result = await action(environment)
    await watch.refresh(sender)
    return result
  }

  return router.area(studioNotes, {
    show: (_input, sender) => {
      const environment = registry.environmentOf(sender)
      if (environment) watch.show(environment.path, sender)
    },
    create: (input, sender) =>
      write(sender, (environment) =>
        createNote(files, environment, {
          ...input,
          createdAt: now().toISOString(),
          revision: 1,
          review: 'open'
        })
      ),
    change: ({ id, version, comment, review }, sender) =>
      write(sender, (environment) => changeNote(files, environment, id, version, { comment, review })),
    restore: (note, sender) => write(sender, (environment) => restoreNote(files, environment, note)),
    remove: ({ id, version }, sender) => write(sender, (environment) => removeNote(files, environment, id, version))
  })
}
