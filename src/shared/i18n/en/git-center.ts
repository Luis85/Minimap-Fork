import type { gitCenter as de } from '../de/git-center'
export const gitCenter: typeof de = {
  title: 'Git Control Center',
  back: 'Back',
  refresh: 'Refresh',
  local: 'Local branches',
  remote: 'origin · locally known',
  trees: 'Worktrees',
  search: 'Search loaded commits',
  empty: (count: number) => (count === 1 ? 'No matches in the loaded commit' : `No matches in ${count} loaded commits`),
  count: (count: number) => (count === 1 ? '1 file' : `${count} files`),
  outside: 'The selected commit is outside the filter.',
  reveal: 'Show in history',
  inspect: 'Jump to selection',
  readError: (area: string, reason: string) => `Could not load ${area}. ${reason}`,
  hint: 'Select a commit or changed file',
  conflicts: 'Conflicts',
  emptyTree: 'Empty tree',
  index: 'Index',
  files: 'Working tree',
  limited: 'Load limit reached',
  merge: 'Merge',
  unknown: 'Unknown status'
}
