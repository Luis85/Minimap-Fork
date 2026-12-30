import type { checks as de } from '../de/checks'

export const checks: typeof de = {
  title: 'Checks',
  durations: 'Check durations',
  /** Warum `checks.save` einen Text nicht annimmt (checks/09). */
  reasons: {
    yaml: 'not valid YAML',
    field: 'unknown field',
    choice: 'exactly one of run, command, checks, confirm and remote',
    value: 'value does not fit',
    event: 'unknown event',
    script: 'script missing',
    check: 'named check missing or not valid',
    'no-branch': 'no folder with its branch',
    'pull-closed': 'pull request already merged or closed',
    remote: 'runs elsewhere, Minimap does not start it',
    required: 'required check: only the human may do this',
    project: 'a check of the project has this name',
    cycle: 'contains itself'
  }
}
