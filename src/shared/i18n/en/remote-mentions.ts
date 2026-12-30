/** Einträge aus Minimap an einer Nachricht (remote-control/246), Teil von `remote.ts`. */
export const remoteMentions = {
  pick: 'From Minimap',
  field: 'Search',
  filter: 'Filter',
  tabs: { all: 'All', sessions: 'Sessions', tickets: 'Tickets', files: 'Files' },
  recent: 'Recently used',
  kinds: { session: 'Session', ticket: 'Ticket', feature: 'Feature', epic: 'Epic', file: 'File', view: 'View' },
  view: {
    pick: 'My view',
    filtered: (page: string, by: string): string => `${page}, filtered by ${by}`,
    draft: 'Draft',
    foreign: 'another project'
  },
  closed: 'closed',
  more: (group: string): string => `All ${group.toLowerCase()}`,
  cut: (count: number): string => `First ${count} results`,
  none: (query: string): string => `Nothing matches “${query}”.`,
  empty: 'No items.',
  reading: 'Reading files …',
  unread: 'Tickets not readable.',
  failed: 'Search not available.',
  full: '10 of 10 items',
  remove: (title: string): string => `Remove ${title}`,
  gone: 'no longer there',
  lost: 'An item is no longer there.',
  count: (count: number): string => (count === 1 ? '1 item' : `${count} items`)
}
