import type { callRefusals as German } from '../de/call-refusals'

export const callRefusals: typeof German = {
  'not-installed': 'Program missing',
  'too-large': 'Prompt too long',
  'program-incompatible': 'Program incompatible',
  'flag-locked': 'Flag locked',
  'flag-unknown': 'Flag unknown',
  'value-invalid': 'Value invalid',
  'path-unsupported': 'Call unavailable',
  'account-missing': 'Account missing',
  'account-duplicate': 'Duplicate account',
  'account-unreachable': 'Account unreachable',
  'account-off': 'Account off in this project',
  'project-unknown': 'Cannot tell which project this worktree belongs to'
}
