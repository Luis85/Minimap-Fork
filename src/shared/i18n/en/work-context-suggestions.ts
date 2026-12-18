/** Suggestions and contributions of agents to a work context (M15, ticket 61; clickdummy 06). */
export const workContextSuggestions = {
  heading: 'Suggestions',
  states: { open: 'Open', deciding: 'Deciding', changed: 'Changed', rejected: 'Rejected' },
  label: (author: string) => `Suggestion · ${author}`,
  kinds: { add: 'New entry', edit: 'Change', remove: 'Removal' },
  current: 'Current version',
  empty: 'Empty',
  removed: 'Removed',
  reject: 'Reject',
  accept: 'Accept',
  combine: 'Combine',
  combination: 'Combination',
  applyCombination: 'Apply combination',
  cancel: 'Cancel',
  undo: 'Undo',
  decisions: (label: string) => `Decision for ${label}`,
  origins: { agent: (author: string) => `Stated by ${author}`, system: 'Recorded by Minimap' },
  agent: 'Agent',
  claimedTests: (count: number) => `${count} reported by agent`
}
