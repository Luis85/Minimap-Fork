/**
 * Die Arbeitsstände als feste Kern-Erweiterung (oberflaechen-architektur/26, ADR 0060): Arbeitsstände mit ihren
 * Sessions und Quellen. Noch eine Hülle ohne Beiträge: Name und Platz in den Listen stehen, der Bereich meldet sich
 * mit seinem Umzug hierüber an.
 */
import { catalogType, definePlugin } from '../define'
import type { workContextsMessages } from './messages'

export const workContextsPlugin = definePlugin({
  id: 'work-contexts',
  title: (m) => m.workContextsArea,
  catalog: catalogType<typeof workContextsMessages>(),
  switch: 'fixed',
  settings: {},
  menuCommands: {},
  pages: {},
  events: []
})
