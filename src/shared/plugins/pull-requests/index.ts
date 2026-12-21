import { pullRequests } from '../../contract/pull-requests'
import { pullRequests as de } from '../../i18n/de/pull-requests'
import { pullRequests as en } from '../../i18n/en/pull-requests'
import { prChecks as checksDe } from '../../i18n/de/pr-checks'
import { prChecks as checksEn } from '../../i18n/en/pr-checks'
import { prDependencies as depsDe } from '../../i18n/de/pr-dependencies'
import { prDependencies as depsEn } from '../../i18n/en/pr-dependencies'
import { definePlugin } from '../define'

export const pullRequestsPlugin = definePlugin({
  id: 'pull-requests',
  title: (m) => m.pullRequests.title,
  contract: { pullRequests },
  events: [],
  messages: {
    de: { pullRequests: de, prChecks: checksDe, prDependencies: depsDe },
    en: { pullRequests: en, prChecks: checksEn, prDependencies: depsEn }
  },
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
      before: 'studio'
    }
  }
})
