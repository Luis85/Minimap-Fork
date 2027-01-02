/** Profilbilder sind entweder ein bekanntes Motiv oder ein kleines JPEG direkt im Agentenprofil. */
import { compactJpeg } from './avatar-jpeg'
import * as v from 'valibot'

/** In Leserichtung der Bildtafel. Nur der Name der Vorlage steht im Profil. */
export const agentAvatars = ['nova', 'echo', 'wave', 'sprout', 'sunny', 'pixel', 'diver', 'coral', 'onyx'] as const
export const avatarPrefix = 'data:image/jpeg;base64,'
export const avatarLimit = 12_288
const encoded = v.pipe(v.string(), v.base64())
const dataUrl = v.pipe(v.string(), v.maxLength(avatarLimit), v.startsWith(avatarPrefix + '/9j/'))

/** Der Bilddecoder bekommt ausschließlich geprüfte Bytes mit begrenzten Abmessungen. */
export function avatarBytes(value: string) {
  if (!v.is(dataUrl, value)) return
  const payload = value.slice(avatarPrefix.length)
  if (!v.is(encoded, payload)) return
  const bytes = Uint8Array.from(atob(payload), (char) => char.charCodeAt(0))
  return compactJpeg(bytes) ? bytes : undefined
}

const uploaded = v.pipe(
  dataUrl,
  v.check((value) => avatarBytes(value) !== undefined)
)
export const agentAvatarSchema = v.union([v.picklist(agentAvatars), uploaded])
