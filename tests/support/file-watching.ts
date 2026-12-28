/** Der Dienst `fileWatching` über echten oder nachgebauten Dateien (dateien/95), für Tests von Explorer und Vorschau. */
import { createFileWatchings, type FileWatchingParts } from '../../src/main/explorer'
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
