/**
 * Welche Pfade einer Liste aus Git im Datenordner liegen (git/08). Gefragt wird einmal je Ordner und Ort, nicht einmal je
 * Datei: `git status` und ein Baum nennen Zehntausende.
 */
import type { DataFolder, PathCaller } from '../ports/data-folder'

/** So viele Fragen stellt die Sicht zugleich. */
const AT_ONCE = 64

async function inBatches<T>(items: readonly T[], run: (item: T) => Promise<void>): Promise<void> {
  for (let at = 0; at < items.length; at += AT_ONCE) await Promise.all(items.slice(at, at + AT_ONCE).map(run))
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
