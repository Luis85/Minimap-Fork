/**
 * Der Import als feste Kern-Erweiterung (oberflaechen-architektur/26, ADR 0060): Sessions und Dateien von außen
 * übernehmen; schaltbar erst mit einem eigenen Ticket (Entscheidung 35). Noch eine Hülle ohne Beiträge: Name und
 * Platz in den Listen stehen, der Bereich meldet sich mit seinem Umzug hierüber an.
 */
import { catalogType, definePlugin } from '../define'
import type { outsideImportMessages } from './messages'

export const outsideImportPlugin = definePlugin({
  id: 'outside-import',
  title: (m) => m.outsideImportArea,
  catalog: catalogType<typeof outsideImportMessages>(),
  switch: 'fixed',
  settings: {},
  menuCommands: {},
  pages: {},
  events: []
})
