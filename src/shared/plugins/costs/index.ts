/**
 * Die Kosten als feste Kern-Erweiterung (oberflaechen-architektur/26, ADR 0060): die Seite Kosten. Noch eine Hülle
 * ohne Beiträge: Name und Platz in den Listen stehen, der Bereich meldet sich mit seinem Umzug hierüber an.
 */
import { catalogType, definePlugin } from '../define'
import type { costsMessages } from './messages'

export const costsPlugin = definePlugin({
  id: 'costs',
  title: (m) => m.costsArea,
  catalog: catalogType<typeof costsMessages>(),
  switch: 'fixed',
  settings: {},
  menuCommands: {},
  pages: {},
  events: []
})
