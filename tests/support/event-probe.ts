/**
 * Eine Probe-Erweiterung mit Ereignissen (architecture/123, ADR 0033), nur in Tests: `probe.done` mit einer Kennung
 * und einem Wort einer Auswahl. Die vier Kern-Erweiterungen melden noch nichts (architecture/127); Tests setzen die
 * Probe mit `vi.mock('@src/shared/plugins', …)` in die Liste und zeigen so, dass ihre Ereignisse im Katalog, im
 * Manifest, im Journal und am Sink ankommen, ohne dass eine Datei des Kerns sie nennt.
 */
import * as v from 'valibot'
import { coreEvent, environment } from '@src/shared/contract/events/define'
import { definePlugin } from '@src/shared/plugins/define'

export const eventProbe = definePlugin({
  id: 'probe',
  contract: {},
  messages: { de: {}, en: {} },
  settings: {},
  menuCommands: {},
  pages: {},
  events: [
    coreEvent('probe.done', 'A probe finished its work.', {
      environment,
      result: v.picklist(['passed', 'failed'])
    })
  ]
})

/** Die Liste der Kern-Erweiterungen mit der Probe: für `vi.mock('@src/shared/plugins', …)`. */
export const withEventProbe = () => ({ corePlugins: [eventProbe] })
