/**
 * Ereignisse der Terminals (erweiterungen/14): Ursprung ist der Zugang zu den
 * Terminals (`main/terminal/terminals.ts`). Ausgabe und Tasten sind keine
 * Ereignisse (Q34): Sie gehen über `terminal.data` mit Flusskontrolle (ADR 0026).
 */
import * as v from 'valibot'
import { terminalIdSchema } from '../../brands'
import { coreEvent } from './define'

/** Die Arten eines Terminals (ADR 0026 Q37). */
export const TERMINAL_KINDS = ['attach', 'start', 'direct', 'shell'] as const

/** Wie es endete: `killed`, wenn die App es beendet hat; die übrigen wie `PtyExit`. */
export const TERMINAL_ENDS = ['exited', 'killed', 'open-failed', 'start-timeout', 'host-lost'] as const

export const terminalEvents = [
  coreEvent('terminal.ended', 'Der Prozess eines Terminals ist zu Ende.', {
    terminalId: terminalIdSchema,
    kind: v.picklist(TERMINAL_KINDS),
    end: v.picklist(TERMINAL_ENDS)
  })
] as const
