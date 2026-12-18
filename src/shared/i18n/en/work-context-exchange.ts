import type { Messages } from '../de'

/** Exchange copy of a work context as Markdown (M15, ticket 67; D15, D26, D29). */
export const workContextExchange: Messages['workContextExchange'] = {
  tab: 'Markdown',
  heading: 'Exchange copy',
  target: 'Checkout',
  noTarget: 'No checkout assigned',
  readable: 'Other people and processes can also read files in the repository.',
  sections: 'Sections',
  derivations: 'Derived',
  withheld: (privateCount: number, notExported: number) =>
    `Excluded · ${privateCount} private · ${notExported} not cleared for export`,
  refused: (count: number) => (count === 1 ? '1 derived document locked' : `${count} derived documents locked`),
  check: 'Review export',
  write: 'Write file',
  cancel: 'Cancel',
  differences: (count: number) => (count === 1 ? '1 difference' : `${count} differences`),
  states: { new: 'New file', update: 'Changes', same: 'Unchanged', protected: 'Protected' },
  causes: {
    foreign: 'Unknown file · reconcile first',
    changed: 'Changed outside · reconcile first',
    uncertain: 'Outcome uncertain · reconcile first',
    link: 'Target is a link'
  },
  changes: { added: 'New', changed: 'Changed', same: 'Unchanged', removed: 'Will be removed' },
  title: 'Title',
  hidden: 'Content hidden',
  unnamed: 'No longer cleared',
  technicalId: 'Technical ID',
  file: 'File',
  next: 'New',
  outcomes: {
    written: (path: string) => `Written · ${path}`,
    uncertain: 'Outcome uncertain · review again',
    failed: 'Not written',
    stopped: {
      target: 'Stopped · target changed',
      file: 'Stopped · file changed',
      content: 'Stopped · content or rights changed',
      protected: 'Stopped · file protected'
    }
  }
}
