import type { Profile } from '../ports/profile'
import type { ProfileRoutes } from '../ipc/profile-routes'

export function profileRoutes(profile: Profile): ProfileRoutes {
  return {
    studioProfile: profile.studio,
    inboxProfile: profile.inbox,
    research: profile.research,
    workflows: profile.workflows,
    sessionChoices: profile.sessionChoices,
    automations: profile.automations,
    recentItems: profile.recents.items,
    boardConfig: profile.boardConfig,
    editor: profile.editor
  }
}
