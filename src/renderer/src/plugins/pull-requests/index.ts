import { pullRequestsPlugin } from '../../../../shared/plugins/pull-requests'
import SidebarPullRequests from '../../components/pull-requests/SidebarPullRequests.vue'
import { prEntryFollowers } from '../../composables/use-pr-entry'
import { defineRendererPlugin } from '../define'

export const pullRequestsRenderer = defineRendererPlugin(pullRequestsPlugin, {
  pages: { pullRequests: { load: () => import('../../components/pull-requests/PullRequestsPage.vue') } },
  sidebarLists: {
    'pull-requests': SidebarPullRequests
  },
  // „Neuer Arbeitsstand mit PR“ beginnt den Entwurf, nicht nur die Seite (`prEntryFollowers`).
  followers: prEntryFollowers
})
