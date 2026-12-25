/**
 * Was der Kern ohne Fenster (`minimap serve`, agenten-zugriff/31) und die CLI, die ihn gestartet hat, über die Pipes des
 * Kindprozesses austauschen (agenten-zugriff/32). Der Kern schreibt auf stdout je Ereignis eine Zeile JSON, nur
 * Kennungen; das Wort dazu gibt die CLI aus. Zurück geht eine Zeile `stop` auf stdin; das Ende von stdin heißt, dass
 * die CLI fort ist. So geht es auf jedem System gleich: Unter Windows hat das Programm der App keine Konsole und
 * bekommt kein Strg+C. Rein: kein Node, kein Electron.
 */
import * as v from 'valibot'
import { AGENT_DOOR_CLOSED_REASONS } from './door-state'
import { CORE_HELD_REASONS, NOT_CHECKED_CAUSES } from './own-commands'

const coreEventSchema = v.variant('event', [
  /** Die Tür ist offen und der Start durch. `server`: der Schalter `mcpServerMinimap`; aus antwortet sie `server-disabled`. */
  v.object({ event: v.literal('ready'), server: v.picklist(['on', 'off']) }),
  /** Die Tür ging nicht auf; der Kern endet. */
  v.object({ event: v.literal('closed'), reason: v.picklist(AGENT_DOOR_CLOSED_REASONS) }),
  /** Auf `stop` hin: `reason` hält den Kern, er läuft weiter. `cause`: woran es bei `not-checked` liegt, wenn das feststeht. */
  v.object({
    event: v.literal('busy'),
    reason: v.picklist(CORE_HELD_REASONS),
    cause: v.fallback(v.optional(v.picklist(NOT_CHECKED_CAUSES)), undefined)
  })
])
export type CoreEvent = v.InferOutput<typeof coreEventSchema>

/** Die Bitte der CLI an den Kern, sich zu beenden, je Strg+C eine; die zweite kurz darauf setzt es durch. */
export const CORE_STOP_LINE = 'stop'

export const coreEventLine = (event: CoreEvent): string => JSON.stringify(event)

/** Das Ereignis einer Zeile; jede andere Zeile (Electron schreibt unter Windows zuerst eine leere) ist `undefined`. */
export function readCoreEvent(line: string): CoreEvent | undefined {
  try {
    const read = v.safeParse(coreEventSchema, JSON.parse(line))
    return read.success ? read.output : undefined
  } catch {
    return undefined
  }
}
