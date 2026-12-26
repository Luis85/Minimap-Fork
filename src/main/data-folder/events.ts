/**
 * Nennt ein Ereignis etwas aus Minimaps Datenordner (agenten-zugriff/65)? Jeder außer dem Besitzer bekommt es dann
 * nicht, live wie beim Nachlesen. Die Nummern der übrigen haben dadurch Lücken; sie sagen nur, dass etwas geschah.
 */
import { join } from 'node:path'
import type { CoreEvent } from '../../shared/contract/events'
import { placesOf } from '../../shared/contract/events/places'
import type { DataFolder, PathCaller } from '../ports/data-folder'

/**
 * Die Frage für `caller`, gemerkt je Pfad: gedacht für einen Durchgang durch das Journal, in dem dieselben Ordner oft
 * vorkommen. Für den Strom je Ereignis eine neue. Ohne Datenordner ist nichts zu.
 */
export function closedEvents(dataFolder: DataFolder | undefined, caller: PathCaller) {
  const known = new Map<string, Promise<boolean>>()
  function isClosed(path: string): Promise<boolean> {
    // Ein Ereignis nennt auch, was es nicht mehr gibt, und einen Verweis selbst.
    const ask = async () =>
      !!dataFolder && ((await dataFolder.closed(path, caller)) || dataFolder.closed(path, caller, { follow: false }))
    const answer = known.get(path) ?? ask()
    known.set(path, answer)
    return answer
  }
  return async (event: CoreEvent): Promise<boolean> => {
    if (!dataFolder) return false
    const places = placesOf(event)
    if (places === 'unclear') return true
    const { folders, entries } = places
    const paths = [...folders, ...folders.flatMap((folder) => entries.map((entry) => join(folder, entry)))]
    return (await Promise.all(paths.map(isClosed))).includes(true)
  }
}
