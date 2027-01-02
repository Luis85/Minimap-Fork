/** Lesender Bildtransport zwischen Rechner und Handy. Das Schreibformat bleibt das des Profils. */
import * as v from 'valibot'
import { agentAvatarSchema, avatarPrefix } from '../agent-profiles/avatar'
import type { RemoteAgentProject } from './agents'
import type { RemoteInboxList } from './inbox'

/** Beim Lesen steht statt eines hochgeladenen Fotos sein SHA-256 im Feld. Vorlagen bleiben beim Namen. */
export const avatarHash = v.pipe(v.string(), v.regex(/^[0-9a-f]{64}$/))
export const remoteAvatar = v.union([avatarHash, agentAvatarSchema])
export const avatarPath = '/avatars/'
export const avatarBatch = 64
export type AvatarSource = 'agents' | 'inbox'
export const avatarPhotos = v.record(avatarHash, v.pipe(agentAvatarSchema, v.startsWith(avatarPrefix)))

export const teamPeople = (projects: RemoteAgentProject[]) => projects.flatMap(({ team }) => team?.agents ?? [])
export const inboxPeople = ({ projects }: RemoteInboxList) =>
  projects.flatMap(({ contacts, resting }) => [...(contacts ?? []), ...(resting ?? [])])
