/**
 * Die Sessions als feste Kern-Erweiterung (oberflaechen-architektur/26, ADR 0060): Raster, Übersicht, Chat und
 * Dialoge der Sessions. Noch eine Hülle ohne Beiträge: Name und Platz in den Listen stehen, der Bereich meldet sich
 * mit seinem Umzug hierüber an.
 */
import { catalogType, definePlugin } from '../define'
import type { sessionsMessages } from './messages'

export const sessionsPlugin = definePlugin({
  id: 'sessions',
  title: (m) => m.sessionsArea,
  catalog: catalogType<typeof sessionsMessages>(),
  switch: 'fixed',
  settings: {},
  menuCommands: {},
  pages: {},
  events: []
})
