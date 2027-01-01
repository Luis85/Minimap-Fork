/** Der Dienst `fileWatching` über echten oder nachgebauten Dateien (dateien/95), für Tests von Explorer und Vorschau. */
import { createFileWatchings, type FileWatchingOf, type FileWatchingParts } from '../../src/main/explorer'
import type { AbsolutePath } from '../../src/shared/brands'
import { servicesOf } from '../fakes/agent-board'
import { fakeFileWatcher } from '../fakes/file-watcher'

export const fileWatchingServices = (
  {
    files,
    watcher = fakeFileWatcher(),
    log = { error: () => {} }
  }: Pick<FileWatchingParts, 'files'> & Partial<FileWatchingParts>,
  open?: () => readonly AbsolutePath[]
) => servicesOf({ fileWatching: { create: createFileWatchings({ files, watcher, log }) } }, open)

/** Der Dienst für ein Fenster, wie ihn die Fensterroute gibt: Dort fragt der Besitzer. */
export function watchingOf(parts: Parameters<typeof fileWatchingServices>[0]): FileWatchingOf {
  const services = fileWatchingServices(parts)
  return (_page, environment, signal) => {
    const service = services.until(signal, 'fileWatching', { caller: { kind: 'owner' }, environment })
    return 'reason' in service ? undefined : service
  }
}
