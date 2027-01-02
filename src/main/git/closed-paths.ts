/**
 * Welche Pfade einer Liste aus Git im Datenordner liegen (git/08). Gefragt wird einmal je Ordner und Ort, nicht einmal je
 * Datei: `git status` und ein Baum nennen Zehntausende.
 */
import { join } from 'node:path'
import type { DataFolder, NamesFrom, PathCaller } from '../ports/data-folder'
import type { NamedFile } from '../ports/repository-view'

/** Unter welchen Namen eine Datei zählt. */
export const namesOf = ({ path, from }: NamedFile): string[] => (from ? [path, from] : [path])

/** So viele Fragen stellt die Sicht zugleich. */
const AT_ONCE = 64

async function inBatches<T>(items: readonly T[], run: (item: T) => Promise<void>): Promise<void> {
  for (let at = 0; at < items.length; at += AT_ONCE) await Promise.all(items.slice(at, at + AT_ONCE).map(run))
}

/** Die Dateien aus `files`, die an einem der Orte `places` Zugangsdaten enthalten, unter jedem Namen (agenten-zugriff/73). */
export async function credentialRows<T extends NamedFile>(
  files: readonly T[],
  places: readonly NamesFrom[],
  rule: DataFolder,
  viewer: PathCaller
): Promise<T[]> {
  const listed = places.map((place) => rule.credentialNames(viewer, place))
  const found = new Set<T>()
  await inBatches(files, async (file) => {
    const names = namesOf(file)
    // Der Pfad genügt meist; am Ort selbst zählt noch das Ziel eines Verweises und unter Windows ein kurzer Name.
    if (names.some((name) => listed.some((isListed) => isListed(name)))) return void found.add(file)
    for (const { folder, projects } of places)
      for (const name of names)
        if (!name.endsWith('/') && (await rule.credentials(join(folder, name), viewer, { projects })))
          return void found.add(file)
  })
  return files.filter((file) => found.has(file))
}

interface Named {
  path: string
  name: string
}

/** Die Pfade je Ordner. Einen ganz neuen Ordner nennt Git mit `/` am Ende; er zählt als Name in seinem Ordner. */
function byFolder(paths: readonly string[]): Map<string, Named[]> {
  const folders = new Map<string, Named[]>()
  for (const path of new Set(paths)) {
    const plain = path.endsWith('/') ? path.slice(0, -1) : path
    const cut = plain.lastIndexOf('/')
    const folder = plain.slice(0, Math.max(cut, 0))
    const known = folders.get(folder)
    const named = { path, name: plain.slice(cut + 1) }
    if (known) known.push(named)
    else folders.set(folder, [named])
  }
  return folders
}

/** Die Pfade aus `paths`, die an einem der Orte `places` zu sind. */
export async function closedPaths(
  paths: readonly string[],
  places: readonly string[],
  rule: DataFolder,
  viewer: PathCaller
): Promise<Set<string>> {
  const closed = new Set<string>()
  await inBatches([...byFolder(paths)], async ([folder, named]) => {
    for (const place of places) {
      const ask = await rule.closedInRepositoryFolder(place, folder, viewer)
      const waiting: { path: string; answer: Promise<boolean> }[] = []
      for (const { path, name } of named) {
        const answer = ask(name)
        if (typeof answer === 'object') waiting.push({ path, answer })
        else if (answer) closed.add(path)
      }
      for (const { path, answer } of waiting) if (await answer) closed.add(path)
    }
  })
  return closed
}

/** Die Frage nach einem Pfad an den Orten `places`, einzeln nachgesehen. */
export const shutAlone =
  (places: readonly string[], rule: DataFolder | undefined, viewer: PathCaller) =>
  async (path: string): Promise<boolean> => {
    for (const place of places) if (await rule?.closedInRepository(place, path, viewer)) return true
    return false
  }

/**
 * Ein Name, wie ihn ein Ordner führen kann. Aus Texten kommen auch andere: leer (`/` am Ende), mit NUL oder zu lang, oder
 * ein Kurzname von Windows (`GEHEIM~1`), hinter dem ein anderer steckt. Sie löst nur der einzelne Blick auf.
 */
const isPlainName = (name: string): boolean => name !== '' && !/[\0~]/.test(name) && Buffer.byteLength(name) <= 255

/** Dieselbe Frage für viele Pfade nacheinander: Je Ordner und Ort sieht sie einmal nach, je Pfad antwortet sie einmal. */
export function shutByFolder(places: readonly string[], rule: DataFolder, viewer: PathCaller) {
  const alone = shutAlone(places, rule, viewer)
  const asksIn = (folder: string) =>
    Promise.all(places.map((place) => rule.closedInRepositoryFolder(place, folder, viewer)))
  const folders = new Map<string, ReturnType<typeof asksIn>>()
  async function look(path: string): Promise<boolean> {
    const cut = path.lastIndexOf('/')
    if (!isPlainName(path.slice(cut + 1))) return alone(path)
    const folder = path.slice(0, Math.max(cut, 0))
    const asks = folders.get(folder) ?? asksIn(folder)
    folders.set(folder, asks)
    for (const ask of await asks) if (await ask(path.slice(cut + 1))) return true
    return false
  }
  const answers = new Map<string, Promise<boolean>>()
  return (path: string): Promise<boolean> => {
    const answer = answers.get(path) ?? look(path)
    answers.set(path, answer)
    return answer
  }
}
