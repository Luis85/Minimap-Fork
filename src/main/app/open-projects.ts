/**
 * Welche Projekte zuletzt offen waren (remote-control/369): `minimap serve --remote` ohne `--folder` öffnet sie, gleich ob
 * vorher die App lief oder der Server. Geht das letzte zu, bleibt es stehen, denn auch die App endet mit ihrem letzten
 * Fenster; beim Beenden ändert sich nichts mehr. Was nur ein Client-Token öffnete, steht nicht in `open`.
 */
import type { AbsolutePath } from '../../shared/brands'
import type { OpenProjects } from '../ports/app-update'
import type { RecentEnvironments } from '../ports/recents'

interface OpenProjectsParts {
  projects: OpenProjects
  open(): readonly AbsolutePath[]
  quitting(): boolean
}

export function rememberOpenProjects({ projects, open, quitting }: OpenProjectsParts) {
  let saved = ''
  return {
    /** Nach jedem Öffnen und Schließen aufzurufen. */
    changed(): void {
      const paths = open()
      const now = JSON.stringify(paths)
      if (paths.length === 0 || quitting() || now === saved) return
      projects.save(paths)
      saved = now
    },
    /** Was der Nutzer aus „Zuletzt geöffnet“ nimmt, geht auch hier nicht wieder von selbst auf. */
    forgetting: (recents: RecentEnvironments): RecentEnvironments => ({
      ...recents,
      forget(path) {
        const result = recents.forget(path)
        const before = projects.read()
        const left = before.filter((one) => one !== path)
        if (!('reason' in result) && left.length < before.length) projects.save(left)
        return result
      }
    })
  }
}
