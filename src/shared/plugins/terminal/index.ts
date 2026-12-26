/**
 * Das Terminal als feste Kern-Erweiterung (oberflaechen-architektur/26, ADR 0060): Terminals und Shells in Feldern.
 * Noch eine Hülle ohne Beiträge: Name und Platz in den Listen stehen, der Bereich meldet sich mit seinem Umzug
 * hierüber an.
 */
import { catalogType, definePlugin } from '../define'
import type { terminalMessages } from './messages'

export const terminalPlugin = definePlugin({
  id: 'terminal',
  title: (m) => m.terminalArea,
  catalog: catalogType<typeof terminalMessages>(),
  switch: 'fixed',
  settings: {},
  menuCommands: {},
  pages: {},
  events: []
})
