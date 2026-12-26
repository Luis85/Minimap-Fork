/**
 * Die Konten als feste Kern-Erweiterung (oberflaechen-architektur/26, ADR 0060): Kontingent, Anmeldung und Abschnitt
 * der Einstellungen; ohne eigenen Ordner unter `components/` (Entscheidung 56). Noch eine Hülle ohne Beiträge: Name
 * und Platz in den Listen stehen, der Bereich meldet sich mit seinem Umzug hierüber an.
 */
import { catalogType, definePlugin } from '../define'
import type { accountsMessages } from './messages'

export const accountsPlugin = definePlugin({
  id: 'accounts',
  title: (m) => m.accountsArea,
  catalog: catalogType<typeof accountsMessages>(),
  switch: 'fixed',
  settings: {},
  menuCommands: {},
  pages: {},
  events: []
})
