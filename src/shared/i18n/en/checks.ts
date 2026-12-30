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
    cycle: 'contains itself'
  }
}
