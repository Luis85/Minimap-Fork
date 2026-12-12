import type { SearchMessages } from '../de/search'

export const search: SearchMessages = {
  open: 'Search',
  openSessions: 'Search sessions',
  openTitle: (keys: string) => `Search (${keys})`,
  label: 'Search',
  field: 'Search',
  placeholder: (folder: string) => `Search in “${folder}”`,
  placeholderStart: 'Search',
  close: 'Close search',
  hits: 'Results',
  filters: 'Filters',
  noMatch: (query: string) => `Nothing matches “${query}”.`,
  tabs: {
    all: 'All',
    sessions: 'Sessions',
    actions: 'Actions',
    tickets: 'Tickets',
    files: 'Files',
    chats: 'Chats',
    text: 'Text'
  },
  groups: {
    quick: 'Quick actions',
    recent: 'Recently used',
    sessions: 'Sessions',
    tickets: 'Tickets',
    files: 'Files',
    actions: 'Actions',
    chats: 'Chats',
    worktrees: 'Worktrees',
    shells: 'Terminals',
    folders: 'Folders',
    text: 'Text'
  },
  /** Zustand als Wort und Kontext der Treffer aus Sessions und Tickets (suche/03). */
  hit: {
    archived: 'archived',
    closed: 'closed',
    feature: 'Feature',
    epic: 'Epic'
  },
  more: (group: string) => `All ${group.toLowerCase()}`
}
