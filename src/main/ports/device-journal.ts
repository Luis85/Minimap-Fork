/** Nur Handlungen mit Wirkung kommen ins Geräteprotokoll (agenten-zugriff/62, E188). */
import type { DeviceAction, DeviceOperation } from '../../shared/agent-api/devices'
export { DEVICE_OPERATIONS, type DeviceOperation } from '../../shared/agent-api/devices'

export interface DeviceJournal {
  /** Jeder Aufruf einer gültigen Kopplung, auch ein lesender. Keine Zeile im Protokoll. */
  seen(id: string): void
  /** Nur die dauerhafte Sessionkennung und das Ergebniswort, nie die Eingabe. */
  record(id: string, operation: DeviceOperation, session: string | undefined, result: string): void
  /** Millisekunden seit 1970. `acted` zählt nur erfolgreiche Handlungen. */
  read(id: string): Promise<{ seen?: number; acted?: number; unavailable?: true; actions?: DeviceAction[] }>
  /** Vor dem Beenden auch ausstehende Gruppen abschließen. */
  save?(): Promise<void>
}
