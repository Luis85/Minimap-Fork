/** Die offenen Projekte für den nächsten Start (remote-control/121): `userData/open-projects.json`. */
import * as v from 'valibot'
import { absolutePathSchema } from '../../../shared/brands'
import { APP_FILES, type AppData } from '../../ports/app-data'
import type { OpenProjects } from '../../ports/app-update'
import { contentOf } from '../../ports/stored-content'

const stored = v.object({ entries: v.array(v.unknown()) })
const entry = v.object({ path: absolutePathSchema })

export function jsonOpenProjects(data: Pick<AppData, 'read' | 'setKey'>): OpenProjects {
  const file = APP_FILES.openProjects
  return {
    read() {
      const content = v.safeParse(stored, contentOf(data.read(file)))
      if (!content.success) return []
      return content.output.entries.flatMap((item) => {
        const known = v.safeParse(entry, item)
        return known.success ? [known.output.path] : []
      })
    },
    // Scheitert es, öffnet der nächste Start weniger; `AppData` schreibt den Grund ins Protokoll.
    save: (paths) =>
      void data.setKey(
        file,
        'entries',
        paths.map((path) => ({ path }))
      )
  }
}
