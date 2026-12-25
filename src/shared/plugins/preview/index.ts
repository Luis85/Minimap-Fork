/**
 * Die Vorschau als feste Kern-Erweiterung (oberflaechen-architektur/26, ADR 0060): Dateien lesen und bearbeiten. Noch
 * eine Hülle ohne Beiträge: Name und Platz in den Listen stehen, der Bereich meldet sich mit seinem Umzug hierüber
 * an.
 */
import { catalogType, definePlugin } from '../define'
import type { previewMessages } from './messages'

export const previewPlugin = definePlugin({
  id: 'preview',
  title: (m) => m.previewArea,
  catalog: catalogType<typeof previewMessages>(),
  switch: 'fixed',
  settings: {},
  menuCommands: {},
  pages: {},
  events: []
})
