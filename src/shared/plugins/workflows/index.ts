/**
 * Die Workflows als feste Kern-Erweiterung (oberflaechen-architektur/26, ADR 0060): Bibliothek, Editor und Monitor
 * der Workflows. Noch eine Hülle ohne Beiträge: Name und Platz in den Listen stehen, der Bereich meldet sich mit
 * seinem Umzug hierüber an.
 */
import { catalogType, definePlugin } from '../define'
import type { workflowsMessages } from './messages'

export const workflowsPlugin = definePlugin({
  id: 'workflows',
  title: (m) => m.workflowsArea,
  catalog: catalogType<typeof workflowsMessages>(),
  switch: 'fixed',
  settings: {},
  menuCommands: {},
  pages: {},
  events: []
})
