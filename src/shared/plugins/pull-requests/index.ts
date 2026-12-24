import { pullRequestsLink as de } from '../../i18n/de/pull-requests-link'
import { pullRequestsLink as en } from '../../i18n/en/pull-requests-link'
import { definePlugin } from '../define'
import { pullRequestEvents } from './events'

export const pullRequestsPlugin = definePlugin({
  id: 'pull-requests',
  title: (m) => m.pullRequests.title,
  // Aus dem Vergleich beim regelmäßigen Lesen (workflows/71).
  events: pullRequestEvents,
  // Lesen und Sessions dazu für die Fernsteuerung (remote-control/12, 13).
  capabilities: ['pull-request-view', 'pull-request-sessions'],
  // Die Fachtexte lädt usePrMessages erst mit der jeweiligen Ansicht.
  messages: { de: { pullRequests: de }, en: { pullRequests: en } },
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
