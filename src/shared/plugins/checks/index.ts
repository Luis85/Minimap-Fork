/**
 * Checks als Kern-Erweiterung (checks/04, ADR 0068): Ein Projekt beschreibt seine Prüfungen als YAML-Dateien, und die
 * Workflow Runtime führt sie aus. Die Erweiterung übersetzt die Definitionen und gibt sie der Bibliothek der Workflows;
 * ihre Operationen (`./operations.ts`) rufen `workflows.*` am Tor, im Namen ihres Aufrufers. Abgeschaltet nennt sie keine
 * Definitionen mehr, also startet nichts Neues.
 */
import { catalogType, definePlugin } from '../define'
import type { checksMessages } from './messages'

export const checksPlugin = definePlugin({
  id: 'checks',
  title: (m) => m.checks.title,
  catalog: catalogType<typeof checksMessages>(),
  settings: {},
  reasonWords: (m) => m.checks.reasons,
  menuCommands: {
    'check-durations': {
      title: (m) => m.checks.durations,
      scope: 'app',
      enabled: (state) => state.inEnvironment,
      menu: 'go',
      section: 'view',
      window: true,
      before: 'go-workspace',
      icon: 'list',
      opens: 'checkDurations'
    }
  },
  // Die Laufzeiten (checks/08); offen steht sie auch am Check eines Pull Requests.
  pages: { checkDurations: { hidden: true, title: (m) => m.checks.durations } },
  events: [],
  // Ergebnis und Pflicht für Pull Requests (checks/06).
  capabilities: ['project-checks'],
  // Freigeben (`workflows.grant`) fehlt mit Absicht: Das tut nur der Mensch.
  calls: ['workflows.effect-plan', 'workflows.start', 'workflows.list-runs', 'workflows.show-run', 'workflows.cancel']
})
