import type { SettingsPageMessages } from '../de/settings-page'

export const settingsPage: SettingsPageMessages = {
  groups: { general: 'General', documents: 'Documents', folder: 'This folder' },
  images: 'External image permissions',
  decisions: { allow: 'Allowed', block: 'Blocked' },
  remove: 'Remove',
  removeHost: (host: string) => `Remove permission for ${host}`,
  noImages: 'No permissions',
  autopilot: 'Autopilot settings'
}
