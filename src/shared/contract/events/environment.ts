/** Ereignisse der Umgebungen (erweiterungen/14): Ursprung ist das Fenster der Umgebung (`main/windows/windows.ts`). */
import { coreEvent, environment } from './define'

export const environmentEvents = [
  coreEvent('environment.opened', 'Ein Fenster zeigt jetzt diese Umgebung.', { environment }),
  coreEvent('environment.closed', 'Das Fenster der Umgebung ist geschlossen.', { environment })
] as const
