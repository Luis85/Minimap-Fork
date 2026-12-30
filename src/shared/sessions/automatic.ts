/**
 * „automatisch“ (always-on-agents/06, Spec Q17), der reine Teil: Welche
 * Sessions der Autopilot gestartet hat, merkt sich Minimap lokal als Liste
 * ihrer IDs. Eine Session trägt das Zeichen, wenn ihre heutige oder eine
 * frühere ID darin steht: Nach `/clear` oder dem Fortsetzen läuft sie unter
 * neuer ID weiter. Lesen und Schreiben der Datei stehen in
 * `src/main/sessions/automatic-sessions.ts`.
 */
import * as v from 'valibot'
import { sessionIdFrom, type SessionId } from '../brands'
import type { Session } from '../session'
import { asObject } from '../util/as-object'

/** Die gespeicherte Datei: ein Objekt mit der Liste unter `ids`; alles andere gilt als leer. */
const storedSchema = v.fallback(v.object({ ids: v.array(v.unknown()) }), { ids: [] })

/** Die gemerkten IDs in ihrer Reihenfolge, die älteste zuerst; ein Eintrag, der keine ID ist, fällt weg. */
export function automaticIdsFrom(stored: unknown): SessionId[] {
  return v.parse(storedSchema, stored).ids.flatMap((entry) => sessionIdFrom(entry) ?? [])
}

/**
 * Der neue Inhalt der Datei mit `ids`. Was `stored` außerdem trägt und diese Fassung nicht kennt, bleibt stehen: Felder und
 * Einträge der Liste (sessions/102). Geschrieben hat sie eine andere Fassung; hier kommt keiner dazu.
 */
export function withAutomaticIds(stored: unknown, ids: readonly SessionId[]): Record<string, unknown> {
  const foreign = v.parse(storedSchema, stored).ids.filter((entry) => sessionIdFrom(entry) === undefined)
  return { ...asObject(stored), ids: [...foreign, ...ids] }
}

/**
 * Die Liste nach dem Merken von `id`: die neue am Ende, höchstens `kept`
 * Einträge, die ältesten fallen weg. `undefined`, wenn `id` schon darin steht.
 */
export function rememberAutomatic(known: readonly SessionId[], id: SessionId, kept: number): SessionId[] | undefined {
  if (known.includes(id)) return undefined
  return [...known, id].slice(-kept)
}

/** Setzt `automatic` an jeder Session, deren heutige oder frühere ID der Autopilot gestartet hat. */
export function withAutomatic(sessions: Session[], ids: ReadonlySet<SessionId>): Session[] {
  if (!ids.size) return sessions
  return sessions.map((session) =>
    [session.id, ...(session.replaces ?? [])].some((id) => ids.has(id)) ? { ...session, automatic: true } : session
  )
}
