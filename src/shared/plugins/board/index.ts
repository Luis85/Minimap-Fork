/**
 * Das Board als feste Kern-Erweiterung (oberflaechen-architektur/26, ADR 0060): Feature Backlog, Tickets und Prüfung
 * (`components/workflow/`). Noch eine Hülle ohne Beiträge: Name und Platz in den Listen stehen, der Bereich meldet
 * sich mit seinem Umzug hierüber an.
 */
import { catalogType, definePlugin } from '../define'
import type { boardMessages } from './messages'

export const boardPlugin = definePlugin({
  id: 'board',
  title: (m) => m.boardArea,
  catalog: catalogType<typeof boardMessages>(),
  switch: 'fixed',
  settings: {},
  menuCommands: {},
  pages: {},
  events: []
})
