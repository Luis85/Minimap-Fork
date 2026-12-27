import type { remoteChats as German } from '../de/remote-chats'

export const remoteChats: typeof German = {
  view: 'Grouping, sorting and filters',
  group: 'Group',
  groups: { project: 'By project', pull: 'By pull request', own: 'Own groups', none: 'No groups' },
  sort: 'Sort',
  sorts: { own: 'Own order', active: 'Recently active', oldest: 'Least recently active', title: 'By title' },
  favorites: 'Favorites',
  others: 'Others',
  noPull: 'No pull request',
  favorite: 'Favorite',
  menu: (title: string): string => `Actions for “${title}”`,
  upward: 'Move up',
  downward: 'Move down',
  empty: 'No chats yet',
  first: 'Write below what you want to create.',
  forbidden: 'This device may not start chats. Allow “Start sessions” on the computer.',
  unsaved: 'Favorite not changed.',
  arrange: 'Arrange',
  arranged: 'Done',
  up: (title: string): string => `Move up: ${title}`,
  down: (title: string): string => `Move down: ${title}`,
  moved: (title: string, at: number, of: number): string => `“${title}” at position ${at} of ${of}`,
  unmoved: 'Order not changed.',
  stuck: {
    sort: 'Dragging only works in your own order.',
    right: 'This device may not rearrange chats. Allow “Approvals and terminal input” on the computer.',
    alone: 'This group has only one chat.'
  }
}
