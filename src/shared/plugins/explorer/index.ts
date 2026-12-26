/**
 * Die Dateien als feste Kern-Erweiterung (oberflaechen-architektur/26, ADR 0060): der Dateibaum der Umgebung. Noch
 * eine Hülle ohne Beiträge: Name und Platz in den Listen stehen, der Bereich meldet sich mit seinem Umzug hierüber
 * an.
 */
import { catalogType, definePlugin } from '../define'
import type { explorerMessages } from './messages'

export const explorerPlugin = definePlugin({
  id: 'explorer',
  title: (m) => m.explorerArea,
  catalog: catalogType<typeof explorerMessages>(),
  switch: 'fixed',
  settings: {},
  menuCommands: {},
  pages: {},
  events: []
})
