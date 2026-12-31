import type { checks as de } from '../de/checks'

export const checks: typeof de = {
  title: 'Checks',
  durations: 'Check durations',
  commits: {
    add: (name: string): string => `Add check ${name}`,
    edit: (name: string): string => `Change check ${name}`,
    remove: (name: string): string => `Delete check ${name}`
  },
  /** Warum `checks.save` einen Text nicht annimmt (checks/09). */
  reasons: {
    yaml: 'not valid YAML',
    field: 'unknown field',
    choice: 'exactly one of run, command, checks, confirm and remote',
    value: 'value does not fit',
    event: 'unknown event',
    script: 'script missing',
    document: 'document: a human reads and accepts it, or it is missing',
    check: 'named check missing or not valid',
    group: 'open group missing; it exists only in the project, with checks: []',
    open: 'open group: it does not run itself, only its checks at the pull request',
    'no-branch': 'no folder with its branch',
    'no-diff': 'cannot be compared with its base branch',
    'pull-closed': 'pull request already merged or closed',
    remote: 'runs elsewhere, Minimap does not start it',
    required: 'required check: only the human may do this',
    project: 'a check of the project has this name',
    cycle: 'contains itself'
  }
}
