export const outsideImport = {
  allow: 'Allow',
  title: 'Import & Sync',
  confirmTitle: 'Allow access to external files?',
  confirmPaths: (paths: string) => `Allow reading these sources?\n\n${paths}`,
  files: 'Choose files',
  folders: 'Choose folders',
  drop: 'Drop or paste external files and folders here.',
  target: 'Destination in project',
  root: 'Project root',
  contents: 'Import folder contents only',
  overview: 'Overview',
  history: 'History',
  cancel: 'Cancel',
  reason: {
    invalid: 'Invalid selection or destination.',
    denied: 'Access denied.',
    missing: 'Missing source or destination.',
    changed: 'Files changed. Check the preview again.',
    space: 'Insufficient space.',
    budget: 'Insufficient backup budget.',
    io: 'File access failed.',
    busy: 'An operation is already running.',
    cancelled: 'Cancelled',
    expired: 'Access or backup expired.',
    storage: 'Local storage unavailable.',
    conflict: 'Unresolved conflict.'
  }
}
