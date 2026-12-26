import type { remoteChats as German } from '../de/remote-chats'

export const remoteChats: typeof German = {
  view: 'Grouping, sorting and filters',
  group: 'Group',
  groups: { status: 'By status', project: 'By project', pull: 'By pull request', own: 'Own groups', none: 'No groups' },
  sort: 'Sort',
  sorts: { newest: 'Recently active', oldest: 'Least recently active', title: 'By title' },
  favorites: 'Favorites',
  others: 'Others',
  noPull: 'No pull request',
  favorite: (title: string): string => `Favorite: ${title}`,
  unsaved: 'Favorite not changed.'
}
