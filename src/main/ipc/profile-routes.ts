import type { Profile } from '../ports/profile'

export interface ProfileRoutes extends Pick<
  Profile,
  'automations' | 'sessionChoices' | 'boardConfig' | 'workflows' | 'research' | 'editor'
> {
  recentItems: Profile['recents']['items']
  studioProfile: Profile['studio']
  inboxProfile: Profile['inbox']
}
