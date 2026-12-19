import type { interactionAccess as German } from '../de/interaction-access'

export const interactionAccess: typeof German = {
  globalDefault: 'On for all folders',
  folder: 'Decisions in this folder',
  choice: {
    default: (on: boolean) => `As for all folders (${on ? 'on' : 'off'})`,
    on: 'On',
    off: 'Off'
  },
  state: {
    active: 'Active',
    inactive: 'Inactive',
    unsupported: 'Not supported',
    unsaved: 'Not saved'
  }
}
