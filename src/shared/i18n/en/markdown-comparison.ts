import type { comparison as de } from '../de/markdown-comparison'
export const comparison: typeof de = {
  mode: 'Comparison view',
  words: 'Word comparison',
  source: 'Source',
  previousChange: 'Previous',
  nextChange: 'Next',
  number: (index, total) => `Change ${index} of ${total}`,
  kinds: { removed: 'Removed', added: 'Inserted', changed: 'Changed', moved: 'Moved' },
  before: 'Before',
  after: 'Now',
  limited: 'The word comparison shows an excerpt. The source view includes every line.',
  markup: 'The visible text is unchanged. Check the source view for changes to the markup.',
  title: 'Compare document',
  base: 'Compare against',
  pick: 'Choose a named version',
  previous: 'Previous lines',
  next: 'Next lines',
  lines: (begin, end, total) => `Lines ${begin}–${end} of ${total}`,
  choices: {
    opening: 'When opened',
    review: 'Last review',
    handoff: 'Last handoff',
    head: 'Git HEAD',
    named: 'Named version'
  },
  missing: {
    opening: 'The version at opening is unavailable.',
    review: 'This file has no confirmed review yet.',
    handoff: 'This file has no confirmed handoff yet.',
    named: 'This file has no named versions yet.',
    deleted: 'The selected version was deleted or belongs to a different file.',
    noRepository: 'This folder is outside a Git repository.',
    noGit: 'Git is unavailable.',
    untracked: 'This file is not in Git HEAD yet.',
    tooLarge: 'The Git version exceeds 1 MiB.',
    notText: 'The Git version is not readable UTF-8 text.',
    unavailable: 'Could not read the comparison version.'
  }
}
