/** `makeFolder` mit `parents`: der Ordner und alle fehlenden darüber (`mkdir -p`). */
import { realpath } from 'node:fs/promises'
import { join } from 'node:path'
import type { Refused } from '../../ports/environment-files'
import { isClosed, namedPlace, outside, type Door } from './door'
import { kindOfPath } from './read'
import { checkReference, inside } from './resolve'
import { codeOf, makeFolderAt } from './write'

type Made = 'created' | 'exists' | Refused

/** Der vorhandene Teil des Pfads muss in der Umgebung liegen; der Rest entsteht. Fehler des Systems gehen weiter. */
export async function makeFolders(door: Door, environment: string, entry: string): Promise<Made> {
  const relative = await checkReference(environment, entry)
  if (relative === undefined) return outside
  if (door.closed) return stepByStep(door, environment, relative)
  const target = join(environment, ...relative.split('/'))
  const result = await makeFolderAt(target, true)
  // Zwischen Prüfen und Anlegen kann ein Verweis entstanden sein.
  const real = await realpath(target)
  return inside(environment, real) && (await kindOfPath(real)) === 'folder' ? result : outside
}

/** Je Ordner durch die Tür, von oben: Jeder neue entsteht in dem, der eben geprüft wurde. */
async function stepByStep(door: Door, environment: string, relative: string): Promise<Made> {
  if (await isClosed(door, join(environment, relative))) return outside
  let result: Made = 'exists'
  let at = await namedPlace(door, environment)
  for (const name of relative.split('/')) {
    const target = join(at, name)
    const real = await existing(target)
    if (real === undefined) {
      const made = await door.near(target, (path) => makeFolderAt(path, false), { writes: true, content: false })
      if (typeof made === 'object') return made
      if (made === 'created') result = made
    }
    // Neu gelesen, denn den Ordner kann eben auch ein anderer angelegt haben.
    at = real ?? (await realpath(target))
    if (!inside(environment, at)) return outside
  }
  return (await kindOfPath(at)) === 'folder' ? result : { reason: 'exists' }
}

const existing = (path: string): Promise<string | undefined> =>
  realpath(path).catch((error: unknown) => {
    if (codeOf(error) === 'ENOENT') return undefined
    throw error
  })
