/** Aufrufe, für die das Fenster den Katalog direkt nutzt (agents-actors-and-personas/78).
 * Nur diese Operationen sind über die gemeinsamen Kanäle erreichbar. */
import { agentsList, agentsStop } from './operations/manage-agents'

export const windowReads = [agentsList] as const
export const windowWrites = [agentsStop] as const
