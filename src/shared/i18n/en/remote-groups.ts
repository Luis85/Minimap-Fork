import type { remoteGroups as German } from '../de/remote-groups'

export const remoteGroups: typeof German = {
  create: 'New group',
  createFor: 'New group …',
  name: 'Group name',
  rest: 'No group',
  of: (title: string): string => `Group: ${title}`,
  edit: (name: string): string => `Edit group: ${name}`,
  save: 'Save',
  remove: 'Delete',
  ask: (name: string): string => `Delete group “${name}”?`,
  reason: {
    empty: 'The name is missing.',
    taken: 'This name already exists.',
    gone: 'This no longer exists.',
    failed: 'Not saved.',
    offline: 'No connection. Not confirmed.'
  }
}
