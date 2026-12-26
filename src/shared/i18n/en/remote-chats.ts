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
  favorite: (title: string): string => `Favorite: ${title}`,
  unsaved: 'Favorite not changed.',
  arrange: 'Arrange',
  arranged: 'Done',
  up: (title: string): string => `Move up: ${title}`,
  down: (title: string): string => `Move down: ${title}`,
  moved: (title: string, at: number, of: number): string => `“${title}” at position ${at} of ${of}`,
  unmoved: 'Order not changed.'
}
