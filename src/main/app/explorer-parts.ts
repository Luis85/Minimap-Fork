/**
 * Was je Fenster Dateien, Vorschau und Suche zeigt; Ordnern und Dateien folgt der Dienst `fileWatching` je Umgebung (dateien/95): Der Zusammenbau reicht es an die Routen
 * (`ipc/routes/all.ts`). Jedes Teil hält seinen Zustand je Fenster und endet mit dessen Bereich. Die Wächter von
 * Branch und Checkout besitzt die feste Erweiterung Git (`ipc/plugins/git`, architecture/130).
 */
import { createExplorerWatch, createFileSearch, createPreviewWatch, createTextSearch } from '../explorer'
import { createEnvironmentFile } from '../environment'
import type { TextSearch } from '../ports/text-search'

type PreviewParts = Parameters<typeof createPreviewWatch>[0]
type WatchParts = Parameters<typeof createExplorerWatch>[0] &
  Parameters<typeof createEnvironmentFile>[0] &
  Omit<PreviewParts, 'tickets'> & { previewTickets: PreviewParts['tickets']; textSearch: TextSearch }

export function explorerParts({
  services,
  files,
  watcher,
  scopeOf,
  log,
  images,
  previewTickets,
  textSearch
}: WatchParts) {
  return {
    explorers: createExplorerWatch({ services, scopeOf }),
    environmentFile: createEnvironmentFile({ files, watcher, scopeOf, log }),
    previews: createPreviewWatch({ services, images, scopeOf, tickets: previewTickets }),
    searches: createFileSearch(),
    texts: createTextSearch(textSearch)
  }
}
