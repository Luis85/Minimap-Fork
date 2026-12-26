/**
 * Das Whiteboard als feste Kern-Erweiterung (oberflaechen-architektur/26, ADR 0060): die Zeichenfläche; schaltbar
 * erst mit einem eigenen Ticket (Entscheidung 35). Noch eine Hülle ohne Beiträge: Name und Platz in den Listen
 * stehen, der Bereich meldet sich mit seinem Umzug hierüber an.
 */
import { catalogType, definePlugin } from '../define'
import type { whiteboardMessages } from './messages'

export const whiteboardPlugin = definePlugin({
  id: 'whiteboard',
  title: (m) => m.whiteboardArea,
  catalog: catalogType<typeof whiteboardMessages>(),
  switch: 'fixed',
  settings: {},
  menuCommands: {},
  pages: {},
  events: []
})
