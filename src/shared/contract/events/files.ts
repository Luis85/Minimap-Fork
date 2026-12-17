/**
 * Ereignisse der Dateien (erweiterungen/14): Ursprung ist der Wächter des
 * Explorers (`main/explorer/watch.ts`), gebündelt wie dort: höchstens eines je
 * gezeigtem Ordner und gesammelter Änderung (Q34).
 */
import { entry } from '../values'
import { coreEvent, environment } from './define'

export const fileEvents = [
  coreEvent('files.changed', 'In einem Ordner, den ein Fenster zeigt, hat sich der Inhalt geändert.', {
    environment,
    folder: entry
  })
] as const
