/**
 * Alte Werte eines Schritts des Umzugs, der nicht in der Datei steht (app-rahmen/120, 133): Sie gelten aus dem Speicher
 * weiter, aber nur, solange die Datei selbst sagt, dass der Schritt noch nicht lief. Lässt sie sich nicht lesen oder
 * ersetzt sie eine kaputte, sagt sie es nicht: Dann hat der Nutzer vielleicht seither etwas widerrufen, und die alten
 * Werte bleiben draußen (E133). Rein: Den Port der Werte kennt nur die Schicht, hier stehen nur die Formen, die sie gibt.
 */
import type { AbsolutePath } from '../../shared/brands'
import { folderKey, type PathPlatform } from '../../shared/path-containment'
import type { StoredFailure } from '../ports/stored-content'

type Values = Readonly<Record<string, unknown>>
/** Ein Schritt des Umzugs mit seinen Werten für alle Ordner oder je Ordner. */
interface Step {
  readonly version: number
  readonly values: Values
}
interface FolderStep {
  readonly version: number
  readonly folders: ReadonlyMap<AbsolutePath, Values>
}
/** Was die Datei über sich sagt: ersetzt sie eine kaputte, und welche Schritte liefen? */
interface Marks {
  readonly replaced?: true
  readonly moved?: readonly number[]
}
type Stored =
  | (Marks & { readonly values: Values; readonly unreadable?: readonly string[] })
  | { readonly reason: StoredFailure }

/** `stored` und darunter die Werte der Schritte, die in der Datei noch fehlen. */
function filled(stored: Stored, steps: readonly Step[]): Stored {
  if ('reason' in stored || stored.replaced) return stored
  const open = steps.filter(({ version }) => !stored.moved?.includes(version))
  const old = open.map(({ values }) => values)
  return old.length === 0 ? stored : { ...stored, values: Object.assign({}, ...old, stored.values) as Values } // prettier-ignore
}

export function createCarried(paths: PathPlatform) {
  const forAll: Step[] = []
  const byFolder = new Map<string, { readonly folder: AbsolutePath; readonly steps: Step[] }>()

  return {
    hold(step: Step | FolderStep): void {
      if ('values' in step) {
        forAll.push(step)
        return
      }
      for (const [folder, values] of step.folders) {
        const id = folderKey(folder, paths)
        const held = byFolder.get(id) ?? { folder, steps: [] }
        held.steps.push({ version: step.version, values })
        byFolder.set(id, held)
      }
    },

    /** Was für alle Ordner gilt (`folder` fehlt) oder in einem. */
    fill: (stored: Stored, folder?: AbsolutePath): Stored =>
      filled(stored, folder === undefined ? forAll : (byFolder.get(folderKey(folder, paths))?.steps ?? [])),

    /**
     * Alle Ordner, auch die, die es nur in den alten Werten gibt. Ersetzt die Datei eine kaputte, stehen diese ohne Wert
     * da und zählen damit als unlesbar: So erfährt das Fenster, wo der Nutzer neu wählen muss.
     */
    allFolders({
      folders,
      replaced,
      moved
    }: Marks & { readonly folders: ReadonlyMap<AbsolutePath, Stored> }): ReadonlyMap<AbsolutePath, Stored> {
      const known = new Set([...folders.keys()].map((folder) => folderKey(folder, paths)))
      const missing = [...byFolder].flatMap(([id, { folder }]) => (known.has(id) ? [] : [folder]))
      const nothing: Stored = { values: {}, ...(replaced && { replaced }), ...(moved && { moved }) }
      const all = [...folders, ...missing.map((folder) => [folder, nothing] as const)]
      return new Map(
        all.map(([folder, stored]) => [folder, filled(stored, byFolder.get(folderKey(folder, paths))?.steps ?? [])])
      )
    }
  }
}
