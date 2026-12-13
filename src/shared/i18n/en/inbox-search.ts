export const searchTools = {
  defer: 'Defer …',
  until: 'Defer until',
  date: 'Date and time',
  accept: 'Defer',
  wake: 'Restore',
  change: 'Change …',
  waiting: (due: string) => 'Deferred until ' + due,
  presets: {
    half: 'In 30 minutes',
    hour: 'In 1 hour',
    afternoon: 'This afternoon',
    morning: 'Tomorrow morning',
    workday: 'Next working day'
  },
  remove: (term: string) => 'Remove ' + term,
  searching: 'Searching …',
  failed: 'Search failed',
  quick: 'Quick search',
  choose: 'Select search',
  quickOptions: {
    reviewer: 'From reviewer',
    unread: 'Unread messages',
    decision: 'Decisions',
    failed: 'Failed deliveries',
    artifact: 'With artifact'
  }
}
