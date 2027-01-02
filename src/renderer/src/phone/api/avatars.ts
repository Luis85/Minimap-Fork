/** Fotos der Agenten auf dem Handy: parallele Listen, Chats und Formulare teilen sich die laufenden Anfragen. */
import * as v from 'valibot'
import { avatarBatch, avatarHash, avatarPath, avatarPhotos, type AvatarSource } from '../../../../shared/remote/avatars'
import { patient } from './outcome'
import { read, type Send } from './sessions'

type Photos = Map<string, Promise<string | undefined>>
type Person = { avatar?: string | undefined }
type Access = { photos: Photos; controller: AbortController }
const connections = new WeakMap<Send, Access>()
const limit = 512

export function forgetAvatars(send: Send) {
  const access = connections.get(send)
  connections.delete(send)
  access?.photos.clear()
  access?.controller.abort()
}

async function fetchBatch(send: Send, source: AvatarSource, keys: string[], signal: AbortSignal) {
  const path = avatarPath + source + '/' + keys.join(',')
  const images = read(avatarPhotos, await patient(() => send(path, undefined, signal)))
  return 'reason' in images ? undefined : images
}

function requestMissing(send: Send, source: AvatarSource, keys: Set<string>, { photos, controller }: Access) {
  const missing = [...keys].filter((key) => !photos.has(key))
  for (let i = 0; i < missing.length; i += avatarBatch) {
    const batch = missing.slice(i, i + avatarBatch)
    const result = fetchBatch(send, source, batch, controller.signal).catch(() => undefined)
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

async function fill(send: Send, source: AvatarSource, access: Access, people: Person[]) {
  const { photos, controller } = access
  if (controller.signal.aborted) {
    // Auch eine verspätete Liste darf keine alten Bildverweise zurückbringen.
    for (const person of people) delete person.avatar
    return false
  }
  const keys = new Set<string>()
  for (const { avatar } of people) if (v.is(avatarHash, avatar)) keys.add(avatar)
  if (!keys.size) return true
  requestMissing(send, source, keys, access)
  trim(photos, keys)
  const ready = await Promise.all(
    people.map(async (person) => {
      const key = person.avatar
      if (!key || !keys.has(key)) return true
      delete person.avatar
      const photo = await photos.get(key)
      if (!photo || controller.signal.aborted) return false
      person.avatar = photo
      return true
    })
  )
  return ready.every(Boolean)
}

/** Vor der Listenabfrage festhalten, damit eine späte Antwort nie zum nächsten Zugang gehört. */
export function avatarsFor(send: Send, source: AvatarSource) {
  const access: Access = connections.get(send) ?? { photos: new Map(), controller: new AbortController() }
  connections.set(send, access)
  return (people: Person[]) => fill(send, source, access, people)
}
