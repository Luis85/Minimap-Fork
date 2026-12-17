/**
 * Renderer-Teil der Beispiel-Erweiterung: der Befehl `zaehlen` aus dem Manifest. Er läuft erst beim ersten Gebrauch
 * und bekommt das Kontextobjekt; die API ist alles, was er von Minimap sieht.
 */
import { defineExtension } from '@minimap/extension-api'
import { openTickets } from './count'

export default defineExtension({
  commands: {
    async zaehlen({ api }) {
      const active = await api.environment.active()
      if ('reason' in active) return
      const listed = await api.tickets.list(active.environment)
      if ('reason' in listed) return api.logger.warn(`Tickets nicht lesbar: ${listed.reason}`)
      const settings = await api.settings.get(active.environment)
      const count = settings['nurOffen'] === false ? listed.tickets.length : openTickets(listed.tickets)
      api.logger.info(`Tickets: ${count}`)
    }
  }
})
