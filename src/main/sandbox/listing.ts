/** Alle Sandboxes dieses Profils (ADR 0045), auch solche, die in „Zuletzt geöffnet“ fehlen. Reste sind keine. */
import type { AbsolutePath } from '../../shared/brands'
import type { SandboxMarker } from '../../shared/sandbox/marker'
import type { SandboxFolders } from '../ports/sandbox-folders'
import { folderIn } from './folder-in'
import type { SandboxGuard } from './guard'
import type { SandboxPlace } from './place'
import type { Sandboxes } from './sandboxes'

export interface ListedSandbox {
  /** Ohne Verweise, wie in „Zuletzt geöffnet“. */
  path: AbsolutePath
  marker: SandboxMarker
}

interface ListingParts {
  folders: Pick<SandboxFolders, 'names'>
  place: SandboxPlace
  guard: Pick<SandboxGuard, 'check'>
  markerOf: Sandboxes['markerOf']
}

/** Lässt sich der Ordner nicht lesen, ist die Liste leer: Dann geschieht auch mit keiner Sandbox etwas. */
export const createSandboxListing =
  ({ folders, place, guard, markerOf }: ListingParts) =>
  async (): Promise<ListedSandbox[]> => {
    const names = await folders.names(place.root)
    if ('reason' in names) return []
    const found = await Promise.all(
      names.map(async (name) => {
        const path = folderIn(place.root, name)
        // `.anlegen-…` und `.loeschen-…` tragen ihre Markierung schon oder noch, sind aber keine Sandboxes.
        if (name.startsWith('.')) return undefined
        const checked = await guard.check(path)
        if ('reason' in checked) return undefined
        const marker = await markerOf(checked.path)
        return marker && { path: checked.path, marker }
      })
    )
    return found.filter((one) => one !== undefined)
  }
