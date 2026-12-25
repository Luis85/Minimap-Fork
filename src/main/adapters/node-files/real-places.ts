/** Der Port `RealPlaces` mit `node:fs` (agenten-zugriff/65). */
import { lstat, readlink, realpath, stat } from 'node:fs/promises'
import { basename, dirname, isAbsolute, join, resolve } from 'node:path'
import type { RealPlace, RealPlaces } from '../../ports/real-places'

/** So vielen Verweisen ins Leere folgt das Auflösen hintereinander, wie Linux. */
const MAX_LINKS = 40

const isMissing = (error: unknown): boolean =>
  ['ENOENT', 'ENOTDIR'].includes((error as NodeJS.ErrnoException | undefined)?.code ?? '')

/** `undefined`, wenn es den Eintrag nicht gibt; jeder andere Fehler bleibt einer. */
async function orMissing<T>(found: Promise<T>): Promise<T | undefined> {
  try {
    return await found
  } catch (error) {
    if (isMissing(error)) return undefined
    throw error
  }
}

/** Gerät und Nummer des Eintrags; Netzlaufwerke geben manchmal keine. */
async function idOf(path: string): Promise<string | undefined> {
  const { dev, ino } = await stat(path, { bigint: true })
  return ino === 0n ? undefined : `${dev}:${ino}`
}

async function existing(real: string): Promise<RealPlace> {
  const ids: Promise<string | undefined>[] = []
  for (let at = real; ; at = dirname(at)) {
    ids.push(idOf(at))
    if (dirname(at) === at) break
  }
  return { path: real, ids: await Promise.all(ids), missing: 0 }
}

const below = (place: RealPlace, names: readonly string[]): RealPlace => ({
  ...place,
  path: join(place.path, ...names),
  missing: place.missing + names.length
})

/** Das Ziel des Verweises `path` als voller Pfad; ein `..` hinter einem Namen hinge an Ordnern, die es nicht gibt. */
async function goalOf(path: string): Promise<string> {
  const target = await readlink(path)
  const names = target.split(/[\\/]/).filter((name) => name !== '' && name !== '.')
  const firstName = names.findIndex((name) => name !== '..')
  if (firstName >= 0 && names.includes('..', firstName)) throw new Error('unclear')
  return isAbsolute(target) ? target : resolve(await realpath(dirname(path)), target)
}

async function placeAt(path: string, follow: boolean, links: number): Promise<RealPlace> {
  const parent = dirname(path)
  if (!follow && parent !== path && (await orMissing(lstat(path)))?.isSymbolicLink())
    return below(await placeAt(parent, true, links), [basename(path)])
  const missing: string[] = []
  for (let at = path; ; at = dirname(at)) {
    const real = await orMissing(realpath(at))
    if (real !== undefined) return below(await existing(real), missing)
    const link = await orMissing(lstat(at))
    if (link) {
      if (!link.isSymbolicLink() || links === 0) throw new Error('unclear')
      return below(await placeAt(await goalOf(at), true, links - 1), missing)
    }
    if (dirname(at) === at) throw new Error('unclear')
    missing.unshift(basename(at))
  }
}

export const realPlaces: RealPlaces = {
  async placeOf(path, { follow = true } = {}) {
    try {
      return isAbsolute(path) ? await placeAt(resolve(path), follow, MAX_LINKS) : undefined
    } catch {
      return undefined
    }
  }
}
