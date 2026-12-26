/**
 * Die Projektkarte als feste Kern-Erweiterung (oberflaechen-architektur/26, ADR 0060): die Karte des Projekts;
 * schaltbar erst mit einem eigenen Ticket (Entscheidung 35). Noch eine Hülle ohne Beiträge: Name und Platz in den
 * Listen stehen, der Bereich meldet sich mit seinem Umzug hierüber an.
 */
import { catalogType, definePlugin } from '../define'
import type { projectMapMessages } from './messages'

export const projectMapPlugin = definePlugin({
  id: 'project-map',
  title: (m) => m.projectMapArea,
  catalog: catalogType<typeof projectMapMessages>(),
  switch: 'fixed',
  settings: {},
  menuCommands: {},
  pages: {},
  events: []
})
