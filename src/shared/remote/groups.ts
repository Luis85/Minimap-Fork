/** Eigene Gruppen für Chats (remote-control/120): selbst angelegt und benannt, am Rechner, für jedes Gerät dieselben. */
import * as v from 'valibot'

const uuid = v.pipe(v.string(), v.uuid())
export const GROUP_NAME_LIMIT = 60
/** Auch ein leerer Name geht durch: Der Rechner sagt, was ihm fehlt. */
const name = v.pipe(v.string(), v.maxLength(GROUP_NAME_LIMIT))
/** Alle Chats eines Gesprächs, damit seine Zweige mitgehen. */
const sessions = v.pipe(v.array(uuid), v.minLength(1), v.maxLength(500))

/** Nach Namen geordnet, auch leere. */
export const remoteGroups = v.array(v.object({ id: v.string(), name: v.string() }))
export type RemoteGroup = v.InferOutput<typeof remoteGroups>[number]

export const remoteGroupOrder = v.variant('do', [
  /** Mit `sessions` liegt das Gespräch gleich darin. */
  v.strictObject({ do: v.literal('create'), name, sessions: v.optional(sessions) }),
  v.strictObject({ do: v.literal('rename'), group: uuid, name }),
  /** Die Gespräche darin bleiben, ohne Gruppe. */
  v.strictObject({ do: v.literal('delete'), group: uuid }),
  /** Ohne `group` liegt das Gespräch in keiner mehr. */
  v.strictObject({ do: v.literal('put'), sessions, group: v.optional(uuid) })
])
export type RemoteGroupOrder = v.InferOutput<typeof remoteGroupOrder>

/** Ohne Grund ist es geschehen. `gone`: Gruppe, Gespräch oder Recht gibt es nicht mehr. */
export const remoteGroupDone = v.object({ reason: v.optional(v.picklist(['empty', 'taken', 'gone', 'failed'])) })
export type RemoteGroupDone = v.InferOutput<typeof remoteGroupDone>
