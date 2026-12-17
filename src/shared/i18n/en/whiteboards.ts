import type { WhiteboardsMessages } from '../de/whiteboards'

/** The whiteboard library: overview, sidebar and storage scope (whiteboards/02). */
export const whiteboards: WhiteboardsMessages = {
  title: 'Whiteboards',
  all: 'All whiteboards',
  groups: 'Groups',
  noGroups: 'No groups',
  empty: 'No whiteboards yet',
  ungrouped: 'Ungrouped',
  search: 'Search whiteboards',
  noMatch: 'No matches',
  /** Why a tile has no preview (whiteboards/03). */
  problem: {
    missing: 'File missing',
    outside: 'Outside the storage',
    unreadable: 'Not readable',
    tooLarge: 'Too large',
    invalid: 'Not a valid canvas'
  },
  scope: {
    label: 'Storage',
    project: 'Project',
    personal: 'Personal'
  }
}
