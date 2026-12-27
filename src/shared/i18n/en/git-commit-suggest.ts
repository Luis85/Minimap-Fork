import type { gitCommitSuggest as German } from '../de/git-commit-suggest'

export const gitCommitSuggest: typeof German = {
  suggest: 'Suggest message',
  cancel: 'Cancel',
  cancelLabel: 'Cancel suggestion',
  suggesting: 'Suggesting …',
  disabled: (reason) => `Suggest message – ${reason}`,
  blocked: {
    'claude-unavailable': 'Claude Code not available',
    'claude-pending': 'Checking Claude Code …',
    'no-staged': 'No staged files',
    busy: 'A Git action is running'
  },
  replace: {
    title: 'Replace message?',
    body: (current) => `The existing message (“${current}”) will be replaced by the suggestion.`,
    action: 'Replace'
  },
  reasons: {
    'step-limit': 'Cannot enforce the step limit',
    'time-limit': 'Time limit reached or cannot be enforced',
    'cost-limit': 'Cannot enforce the cost limit',
    'redaction-unavailable': 'Cannot read the redaction patterns',
    'claude-missing': 'Claude Code not found',
    'program-incompatible': 'Claude Code is too old for suggestions or the selected program is incompatible',
    'provider-off': 'Claude is disabled',
    'git-unusable': 'Git is missing or too old',
    'not-permitted': 'A folder rule blocks suggestions',
    'account-off': 'Default account off in this project',
    'project-unknown': 'Cannot tell which project this worktree belongs to',
    'no-repo': 'No Git repository',
    worktree: 'Only available in the main folder',
    'nothing-staged': 'No staged files',
    busy: 'A suggestion is already running',
    cancelled: 'Suggestion cancelled',
    timeout: 'Suggestion timed out',
    empty: 'Claude did not suggest a message',
    failed: 'Suggestion failed'
  }
}
