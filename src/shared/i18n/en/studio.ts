import type { StudioMessages } from '../de/studio'

export const studio: StudioMessages = {
  heading: 'Prototypes',
  add: 'Add prototype',
  empty: 'No prototypes',
  unset: (count) => `Not set up (${count})`,
  noSource: 'no source',
  noSession: 'no session',
  openNotes: (count) => `${count} open`,
  newer: 'Saved by a newer version',
  problems: (count) => (count === 1 ? '1 file has errors' : `${count} files have errors`),
  problem: {
    conflicted: 'Conflict in the file',
    'invalid-format': 'Not valid JSON',
    'invalid-fields': 'Invalid fields'
  },
  menu: {
    label: (name) => `Actions for ${name}`,
    plusLabel: 'Add prototype',
    open: 'Open',
    assign: 'Assign session …',
    change: 'Change session …',
    newSession: 'New session …',
    remove: 'Remove',
    addDevUrl: 'Add dev URL …',
    create: 'Create prototype …'
  },
  remove: {
    title: (name) => `Remove “${name}”?`,
    action: 'Remove'
  },
  devUrl: {
    title: 'Add dev URL',
    name: 'Name',
    address: 'Address',
    save: 'Save',
    cancel: 'Cancel',
    reasons: {
      invalid: 'Not an http or https address',
      'not-loopback': 'Only localhost or 127.0.0.1',
      credentials: 'Without user name and password',
      query: 'Without query and fragment'
    }
  },
  assign: {
    title: 'Assign session',
    none: 'No sessions',
    assign: 'Assign',
    cancel: 'Cancel'
  },
  start: {
    createName: 'Prototype',
    createPrompt: 'Build a clickdummy at .scratch/<area>/prototype/<topic>/clickdummy.html.',
    prompt: (name, source) => `Work on the prototype “${name}” (${source}).`
  },
  openInStudio: 'Open in Studio',
  failed: 'Studio',
  reasons: {
    changed: 'Changed in the meantime',
    gone: 'Deleted in the meantime',
    exists: 'Already exists',
    'newer-version': 'Saved by a newer version',
    locked: 'Locked',
    'invalid-source': 'Source rejected',
    other: 'Not saved'
  }
}
