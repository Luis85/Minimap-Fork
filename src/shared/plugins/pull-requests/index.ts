import { pullRequests } from '../../contract/pull-requests'
import { pullRequests as de } from '../../i18n/de/pull-requests'
import { pullRequests as en } from '../../i18n/en/pull-requests'
import { definePlugin } from '../define'

export const pullRequestsPlugin = definePlugin({
  id: 'pull-requests',
  title: (m) => m.pullRequests.title,
  contract: { pullRequests },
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
  pages: { pullRequests: {} },
  ribbonAreas: {
    'pull-requests': {
      title: (m) => m.pullRequests.title,
      icon: 'branch',
      searchIcon: 'branch',
      overview: true,
      page: 'pullRequests',
      before: 'workflows'
    }
  }
})
