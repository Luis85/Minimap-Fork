export const reviewNotes = {
  add: 'Feedback',
  title: 'Feedback on selection',
  kind: 'Type',
  body: 'Feedback',
  save: 'Save',
  cancel: 'Cancel',
  failed: 'Could not save. Check if the document or feedback has changed.',
  changed: 'The selection has changed. Select the text again.',
  long: 'The selection is too long. Select up to 32,000 characters.',
  close: 'Close feedback',
  next: 'Next comment',
  previous: 'Previous comment',
  kinds: {
    comment: 'Comment',
    question: 'Question',
    change: 'Change request',
    problem: 'Problem',
    suggestion: 'Suggestion'
  },
  statuses: { open: 'Open', review: 'For review', done: 'Done' },
  actions: { open: 'Reopen', review: 'Submit for review', done: 'Mark done' },
  jump: (start: number, end: number) => 'Go to text · Line ' + start + (start === end ? '' : '–' + end),
  pin: (count: number) => (count === 1 ? 'One comment on this text' : count + ' comments on this text')
}
