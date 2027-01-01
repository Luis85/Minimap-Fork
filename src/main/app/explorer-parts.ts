/**
 * Was je Fenster Dateien, Vorschau und Suche zeigt; Ordnern und Dateien folgt der Dienst `fileWatching` je Umgebung
 * (dateien/95). Der Zusammenbau reicht es an die Routen (`ipc/routes/all.ts`). Jedes Teil hält seinen Zustand je Fenster und endet mit dessen Bereich. Die Wächter von
 * Branch und Checkout besitzt die feste Erweiterung Git (`ipc/plugins/git`, architecture/130).
 */
import {
  createExplorerWatch,
  createFileSearch,
  createPreviewWatch,
  createTextSearch,
  type FileWatchingOf
} from '../explorer'
import { windowServices, type WindowServiceParts } from '../ipc/routes/agent-operations'
import { createEnvironmentFile } from '../environment'
import type { TextSearch } from '../ports/text-search'

type PreviewParts = Parameters<typeof createPreviewWatch>[0]
type WatchParts = WindowServiceParts &
  Parameters<typeof createEnvironmentFile>[0] &
  Pick<PreviewParts, 'images'> & { previewTickets: PreviewParts['tickets']; textSearch: TextSearch }

export function explorerParts({
  services,
  registry,
  files,
  watcher,
  scopeOf,
  log,
  images,
  previewTickets,
  textSearch
}: WatchParts) {
  const inWindow = windowServices({ services, registry })
  const watchingOf: FileWatchingOf = (page, root, signal) => {
    const here = inWindow(page)
    const service = 'reason' in here ? here : here.until(signal, 'fileWatching', root)
    return 'reason' in service ? undefined : service
  }
  return {
    explorers: createExplorerWatch({ watchingOf, scopeOf }),
    environmentFile: createEnvironmentFile({ files, watcher, scopeOf, log }),
    previews: createPreviewWatch({ watchingOf, images, scopeOf, tickets: previewTickets }),
    searches: createFileSearch(),
    texts: createTextSearch(textSearch)
  }
}
