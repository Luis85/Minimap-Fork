import { pullRequestsPlugin } from '../../../../shared/plugins/pull-requests'
import SidebarPullRequests from '../../components/pull-requests/SidebarPullRequests.vue'
import { usePrEntry } from '../../composables/use-pr-entry'
import { defineRendererPlugin } from '../define'

export const pullRequestsRenderer = defineRendererPlugin(pullRequestsPlugin, {
  pages: { pullRequests: { load: () => import('../../components/pull-requests/PullRequestsPage.vue') } },
  sidebarLists: {
    'pull-requests': SidebarPullRequests
  },
  commands: {
    'new-pr-work-context': () => {
      const { begin } = usePrEntry()
      return () => void begin()
    }
  }
})
