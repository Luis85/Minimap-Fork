/** Wem ein Start vom Handy oder aus einem Chat gehört (remote-control/145). */
import type { AbsolutePath } from '../../shared/brands'
import { localOwner, type Connection } from '../ports/connection'
import type { WindowRegistry } from '../ports/window-registry'

/** Das Fenster des Projekts, sonst der Kern, solange es ohne Fenster offen ist (`minimap serve`). */
export function startOwner(
  registry: Pick<WindowRegistry, 'environmentPages'>,
  /** Die offenen Projekte, die das Handy sehen darf. */
  open: () => readonly AbsolutePath[]
) {
  return (root: AbsolutePath): Connection | undefined => {
    const window = registry.environmentPages().find(({ environment }) => environment.path === root)?.page
    if (window) return window
    const isOpen = () => open().includes(root)
    return isOpen() ? localOwner(isOpen) : undefined
  }
}
