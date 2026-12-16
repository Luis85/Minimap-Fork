/**
 * Vertrag für den Systemmonitor (systemmonitor/01): Die Seite meldet, dass sie
 * sichtbar ist (`watch`), und bekommt dann alle 2 s einen Stand
 * (`onSnapshot`); verdeckt oder geschlossen meldet sie sich ab (`unwatch`).
 * Ohne Abo misst der Hauptprozess nichts (Spec Q28).
 *
 * Die Terminals (systemmonitor/02) und die Zeile „Claude Code“ (03) kommen als
 * weitere Felder des Stands dazu.
 */
import * as v from 'valibot'
import { APP_PROCESS_KINDS, type MonitorSnapshot } from '../system-monitor/snapshot'
import { event, message, none, request, nothing, schemaOf } from './define'

// Ohne `v.finite()`: Das Manifest in JSON Schema kennt es nicht; endliche Werte sichert der Adapter.
const amount = v.pipe(v.number(), v.minValue(0))

const snapshot = schemaOf<MonitorSnapshot>()(
  v.object({
    app: v.array(
      v.object({
        pid: v.pipe(v.number(), v.integer(), v.minValue(0)),
        kind: v.picklist(APP_PROCESS_KINDS),
        cpuPercent: amount,
        memoryBytes: amount,
        label: v.exactOptional(v.string())
      })
    )
  })
)

export const monitor = {
  /** Ab jetzt misst der Hauptprozess für dieses Fenster; der erste Stand kommt sofort. Ändert nichts. */
  watch: request('monitor.watch', { in: none, out: nothing, reads: true }),
  /** Die Seite ist zu oder verdeckt: nicht mehr messen. */
  unwatch: message('monitor.unwatch', { in: none, reads: true }),
  snapshot: event('monitor.snapshot', snapshot)
}
