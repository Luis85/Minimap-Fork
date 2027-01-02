import * as v from 'valibot'

/** In Leserichtung der Bildtafel. Nur der Name der Vorlage steht im Profil. */
export const agentAvatars = ['nova', 'echo', 'wave', 'sprout', 'sunny', 'pixel', 'diver', 'coral', 'onyx'] as const
export const avatarPrefix = 'data:image/jpeg;base64,'
export const avatarLimit = 12_288
const uploaded = v.pipe(
  v.string(),
  v.maxLength(avatarLimit),
  v.startsWith(avatarPrefix + '/9j/'),
  v.check((value) => v.is(v.pipe(v.string(), v.base64()), value.slice(avatarPrefix.length)))
)
export const agentAvatarSchema = v.union([v.picklist(agentAvatars), uploaded])
export type AgentAvatar = v.InferOutput<typeof agentAvatarSchema>
