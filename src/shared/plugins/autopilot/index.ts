/**
 * Der Autopilot als feste Kern-Erweiterung (oberflaechen-architektur/26, ADR 0060): Läufe und Rückfragen des
 * Autopiloten für Tickets. Noch eine Hülle ohne Beiträge: Name und Platz in den Listen stehen, der Bereich meldet
 * sich mit seinem Umzug hierüber an.
 */
import { catalogType, definePlugin } from '../define'
import type { autopilotMessages } from './messages'

export const autopilotPlugin = definePlugin({
  id: 'autopilot',
  title: (m) => m.autopilotArea,
  catalog: catalogType<typeof autopilotMessages>(),
  switch: 'fixed',
  settings: {},
  menuCommands: {},
  pages: {},
  events: []
})
