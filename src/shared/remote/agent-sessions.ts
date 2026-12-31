/** Bestehende Sessions an einen Agenten hängen (remote-control/535): nur die Zuordnung, an der Session ändert sich nichts. */
import * as v from 'valibot'

const id = v.pipe(v.string(), v.nonEmpty(), v.maxLength(200))
/** So viele nimmt ein Auftrag. */
export const ASSIGN_LIMIT = 200

export const remoteAssignment = v.strictObject({
  session: id,
  /** Weitere in demselben Auftrag, etwa die Zweige des Gesprächs: alle oder keine. */
  more: v.pipe(v.array(id), v.maxLength(ASSIGN_LIMIT - 1)),
  /** Seine Adresse; ohne sie löst der Auftrag die Zuordnung. */
  agent: v.optional(v.pipe(v.string(), v.nonEmpty(), v.maxLength(256)))
})
export type RemoteAssignment = v.InferOutput<typeof remoteAssignment>

/**
 * Warum nichts geändert ist. `gone`: Eine der Sessions oder das Recht gibt es nicht mehr. `closed`: Ein Projekt ist zu.
 * `no-agent`: Diesen Agenten gibt es im Projekt der Session nicht. `taken`: Eine gehört schon zu einem anderen.
 */
export const assignRefusals = ['gone', 'closed', 'no-agent', 'taken', 'failed'] as const
export type AssignRefusal = (typeof assignRefusals)[number]

/** Ohne Grund ist es geschehen. */
export const remoteAssigned = v.object({ reason: v.optional(v.picklist(assignRefusals)) })
export type RemoteAssigned = v.InferOutput<typeof remoteAssigned>
