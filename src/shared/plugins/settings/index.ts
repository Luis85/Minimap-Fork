/**
 * Die Einstellungen als feste Kern-Erweiterung (oberflaechen-architektur/26, ADR 0060): die Seite Einstellungen samt
 * `components/environment-file/` (Entscheidung 34). Noch eine Hülle ohne Beiträge: Name und Platz in den Listen
 * stehen, der Bereich meldet sich mit seinem Umzug hierüber an.
 */
import { catalogType, definePlugin } from '../define'
import type { settingsMessages } from './messages'

export const settingsPlugin = definePlugin({
  id: 'settings',
  title: (m) => m.settingsArea,
  catalog: catalogType<typeof settingsMessages>(),
  switch: 'fixed',
  settings: {},
  menuCommands: {},
  pages: {},
  events: []
})
