/** Nur die Geräteformen der am Tor registrierten Kernoperationen. */
import { deviceSessionHandlers, deviceSessionOperations } from './session-views'
import { deviceStartHandlers, deviceStartOperations } from './device-starts'
import { deviceWriteHandlers, deviceWriteOperations } from './write-sessions'

export const deviceOperations = [
  ...deviceSessionOperations,
  ...deviceStartOperations,
  ...deviceWriteOperations
] as const
export const deviceViews = { ...deviceSessionHandlers, ...deviceStartHandlers, ...deviceWriteHandlers }
