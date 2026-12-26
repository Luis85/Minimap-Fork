import type { gitReasons as de } from '../de/git-reasons'

export const gitReasons: typeof de = {
  'no-window': 'no window',
  'not-visible': 'place not on screen',
  'git-missing': 'Git is missing',
  'no-repository': 'no repository',
  'git-failed': 'Git gave no readable answer',
  'preview-unavailable': 'sessions not readable',
  'unknown-worktree': 'unknown worktree',
  'unknown-base': 'unknown base',
  'not-main-folder': 'not the main folder',
  unlisted: 'not in the list',
  untracked: 'not in the last commit',
  unreadable: 'not readable',
  unavailable: 'not available',
  binary: 'not text',
  'not-text': 'not text',
  'too-large': 'too large'
}
