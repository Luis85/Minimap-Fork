/** Gemerkte Tabs für Tests der Oberfläche (app-rahmen/95), wie der Hauptprozess sie liefert und die Oberfläche sie schreibt. */
import type { StoredLayout } from '@src/shared/contract/stored-layout'
import { rememberedTabs, type StoredTabs } from '@src/shared/contract/stored-tabs'

/** Was `app.layout` für einen alten Eintrag (Fassung 1) mit `layout` liefert. */
export const legacyEntry = (layout: StoredLayout, missing: string[] = []) => ({ ...rememberedTabs(layout)!, missing })

/** Das Raster im losen Tab und dahinter der unbenannte Workspace-Tab mit `layout`, wie die Oberfläche es merkt. */
export const behindGrid = (layout: StoredLayout, front = 0): StoredTabs => ({
  version: 2,
  tabs: [
    { kind: 'loose', view: { kind: 'page', page: { kind: 'grid' } } },
    { kind: 'workspace', layout, number: 1 }
  ],
  front,
  workspace: 1
})
