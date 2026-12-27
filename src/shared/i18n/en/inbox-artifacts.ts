import type { inboxArtifacts as German } from '../de/inbox-artifacts'
export const inboxArtifacts: typeof German = {
  attach: 'Attach a copy…',
  title: 'Copy file into conversation',
  source: 'Project-relative path',
  limit: (mb) => 'up to ' + mb + ' MiB',
  cancel: 'Cancel',
  confirm: 'Copy and attach',
  close: 'Close',
  noPreview: (bytes) => 'No text preview · ' + bytes + ' bytes',
  errors: {
    outside: 'Unsafe project-relative path',
    'credential-file': 'The file contains credentials.',
    missing: 'File missing',
    'too-large': 'File is too large.',
    archived: 'The conversation is not open.',
    unavailable: 'Inbox unavailable',
    failed: 'File unavailable'
  }
}
