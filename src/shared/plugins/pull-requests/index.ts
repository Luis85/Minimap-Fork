import { catalogType, definePlugin } from '../define'
import type { pullRequestsMessages } from './messages'

export const pullRequestsPlugin = definePlugin({
  id: 'pull-requests',
  title: (m) => m.pullRequests.title,
  // Lesen und Sessions dazu für die Fernsteuerung und die Übergabe an den Autopiloten (remote-control/12, 13, 23).
  capabilities: ['pull-request-view', 'pull-request-sessions', 'pull-request-handover'],
  events: [],
  // Die Fachtexte lädt usePrMessages erst mit der jeweiligen Ansicht.
  catalog: catalogType<typeof pullRequestsMessages>(),
  settings: {},
  menuCommands: {
    'new-pr-work-context': {
      title: (m) => m.pullRequests.newWorkContext,
      keys: 'Mod+Alt+N',
      scope: 'app',
      enabled: (s) => s.inEnvironment,
      menu: 'file',
      section: 'file',
      window: true,
      before: 'new-terminal',
      overview: { area: 'general', before: 'app-search' }
    }
  },
  pages: { pullRequests: { title: (m) => m.pullRequests.title } },
  ribbonAreas: {
    'pull-requests': {
      title: (m) => m.pullRequests.title,
      icon: 'branch',
      searchIcon: 'branch',
      overview: true,
      page: 'pullRequests',
      before: 'studio',
      fallbackBefore: 'projectMap'
    }
  }
})
