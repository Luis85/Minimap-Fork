/**
 * Der Agentenzugriff als feste Kern-Erweiterung (oberflaechen-architektur/26, ADR 0060): Freigaben, Tokens und
 * `components/mcp-server/`. Noch eine Hülle ohne Beiträge: Name und Platz in den Listen stehen, der Bereich meldet
 * sich mit seinem Umzug hierüber an.
 */
import { catalogType, definePlugin } from '../define'
import type { agentAccessMessages } from './messages'

export const agentAccessPlugin = definePlugin({
  id: 'agent-access',
  title: (m) => m.agentAccessArea,
  catalog: catalogType<typeof agentAccessMessages>(),
  switch: 'fixed',
  settings: {},
  menuCommands: {},
  pages: {},
  events: []
})
