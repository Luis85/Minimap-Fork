/** Fotos der Agenten auf dem Handy: parallele Listen, Chats und Formulare teilen sich die laufenden Anfragen. */
import * as v from 'valibot'
import { avatarBatch, avatarHash, avatarPath, avatarPhotos, type AvatarSource } from '../../../../shared/remote/avatars'
import { patient } from './outcome'
import { read, type Send } from './sessions'

type Photos = Map<string, Promise<string | undefined>>
type Person = { avatar?: string | undefined }
const connections = new WeakMap<Send, Photos>()
const limit = 512

async function fetchBatch(send: Send, source: AvatarSource, keys: string[]) {
  const path = avatarPath + source + '/' + keys.join(',')
  const images = read(avatarPhotos, await patient(() => send(path)))
  return 'reason' in images ? undefined : images
}

function requestMissing(send: Send, source: AvatarSource, keys: Set<string>, photos: Photos) {
  const missing = [...keys].filter((key) => !photos.has(key))
  for (let i = 0; i < missing.length; i += avatarBatch) {
    const batch = missing.slice(i, i + avatarBatch)
    const result = fetchBatch(send, source, batch).catch(() => undefined)
    for (const key of batch) {
      const photo: Promise<string | undefined> = result.then((images) => {
        const image = images?.[key]
        // Die nächste Liste darf es wieder versuchen.
        if (!image && photos.get(key) === photo) photos.delete(key)
        return image
      })
      photos.set(key, photo)
    }
  }
}

/** Auch nach vielen Änderungen bleiben höchstens 512 Fotos oder die der aktuellen Liste im Speicher. */
function trim(photos: Photos, keys: Set<string>) {
  for (const key of photos.keys()) {
    if (photos.size <= limit) return
    if (!keys.has(key)) photos.delete(key)
  }
}

export async function fillAvatars(send: Send, source: AvatarSource, people: Person[]) {
  const keys = new Set<string>()
  for (const { avatar } of people) if (v.is(avatarHash, avatar)) keys.add(avatar)
  if (!keys.size) return true
  const photos: Photos = connections.get(send) ?? new Map()
  connections.set(send, photos)
  requestMissing(send, source, keys, photos)
  trim(photos, keys)
  const ready = await Promise.all(
    people.map(async (person) => {
      const key = person.avatar
      if (!key || !keys.has(key)) return true
      const photo = await photos.get(key)
      if (photo) person.avatar = photo
      else delete person.avatar
      return !!photo
    })
  )
  return ready.every(Boolean)
}
