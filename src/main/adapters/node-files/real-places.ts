/**
 * Der Port `RealPlaces` mit `node:fs` (agenten-zugriff/65). Ein Pfad über einen offenen Ordner (`held-path.ts`) nennt
 * dessen wirklichen Ort und liest die Kennungen über den Griff: So gilt die Antwort dem Ordner, der offen ist, auch wenn
 * jemand den Pfad dorthin inzwischen getauscht hat.
 */
import { lstat, readdir, readlink, realpath, stat } from 'node:fs/promises'
import { basename, dirname, isAbsolute, join, resolve } from 'node:path'
import type { RealPlace, RealPlaces } from '../../ports/real-places'
import { heldParts } from './held-path'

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

/** Der Ort eines offenen Ordners, oder der Eintrag `name` darin, ohne ihm zu folgen. */
async function heldPlace(base: string, name: string | undefined): Promise<RealPlace> {
  const path = await readlink(base)
  const depth = path.split('/').filter((part) => part !== '').length
  // Einer mehr als nötig: Die Wurzel ist auch über sich selbst.
  const found = await Promise.all(
    Array.from({ length: depth + 2 }, (_folder, up) => idOf(`${base}${'/..'.repeat(up)}`))
  )
  if (found.at(-1) !== found.at(-2)) throw new Error('unclear')
  const folder: RealPlace = { path, ids: found.slice(0, -1), missing: 0 }
  if (name === undefined) return folder
  const entry = await orMissing(lstat(join(base, name), { bigint: true }))
  if (!entry || entry.isSymbolicLink()) return below(folder, [name])
  return { path: join(path, name), ids: [`${entry.dev}:${entry.ino}`, ...folder.ids], missing: 0 }
}

async function holds(folder: string, [first, ...rest]: readonly ((name: string) => boolean)[]): Promise<boolean> {
  if (!first) return true
  try {
    for (const name of await readdir(folder)) if (first(name) && (await holds(join(folder, name), rest))) return true
    return false
  } catch (error) {
    return !isMissing(error)
  }
}

/** Der Ordner und alle darin, bis zum ersten Treffer. */
async function checkoutBelow(folder: string, lists: Parameters<RealPlaces['checkoutHolds']>[1]): Promise<boolean> {
  try {
    const entries = await readdir(folder, { withFileTypes: true })
    if (entries.some(({ name }) => name.toLowerCase() === '.git'))
      for (const names of lists) if (await holds(folder, names)) return true
    for (const entry of entries)
      if (entry.isDirectory() && (await checkoutBelow(join(folder, entry.name), lists))) return true
    return false
  } catch (error) {
    return !isMissing(error)
  }
}

export const realPlaces: RealPlaces = {
  holds,
  async checkoutHolds(folder, lists) {
    if (lists.length === 0) return false
    try {
      return (await lstat(folder)).isDirectory() && (await checkoutBelow(folder, lists))
    } catch (error) {
      return !isMissing(error)
    }
  },
  isCheckout: (folder) =>
    lstat(`${folder}/.git`).then(
      () => true,
      (error: unknown) => (isMissing(error) ? false : undefined)
    ),
  async linksIn(folder) {
    try {
      const entries = await readdir(folder, { withFileTypes: true })
      return entries.filter((entry) => entry.isSymbolicLink()).map(({ name }) => name)
    } catch (error) {
      return isMissing(error) ? [] : undefined
    }
  },
  async placeOf(path, { follow = true } = {}) {
    try {
      const open = follow ? undefined : heldParts(path)
      if (open) return { ...(await heldPlace(open.base, open.name)), held: true }
      return isAbsolute(path) ? await placeAt(resolve(path), follow, MAX_LINKS) : undefined
    } catch {
      return undefined
    }
  }
}
