/**
 * Welche Projekte zuletzt offen waren (remote-control/369): `minimap serve --remote` ohne `--folder` öffnet sie, gleich ob
 * vorher die App lief oder der Server. Geht das letzte zu, bleibt es stehen, denn auch die App endet mit ihrem letzten
 * Fenster; beim Beenden ändert sich nichts mehr.
 */
import type { AbsolutePath } from '../../shared/brands'
import type { OpenProjects } from '../ports/app-update'

interface OpenProjectsParts {
  projects: Pick<OpenProjects, 'save'>
  open(): readonly AbsolutePath[]
  quitting(): boolean
}

/** Nach jedem Öffnen und Schließen aufzurufen. */
export function rememberOpenProjects({ projects, open, quitting }: OpenProjectsParts): () => void {
  let saved = ''
  return () => {
    const paths = open()
    const now = JSON.stringify(paths)
    if (paths.length === 0 || quitting() || now === saved) return
    projects.save(paths)
    saved = now
  }
}
