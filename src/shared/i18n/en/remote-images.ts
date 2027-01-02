/** Anhänge einer Nachricht auf der Handyseite (Teil von `remote.ts`). */
export const remoteImages = {
  add: 'Add',
  paste: 'Paste',
  pick: 'Photo or file',
  removeFile: (name: string): string => `Remove ${name}`,
  count: (count: number): string => (count === 1 ? '1 attachment' : `${count} attachments`),
  one: (at: number): string => `Image ${at}`,
  remove: (at: number): string => `Remove image ${at}`,
  attached: (count: number): string => (count === 1 ? '1 image' : `${count} images`),
  nth: (at: number, of: number): string => (of === 1 ? 'Image' : `Image ${at} of ${of}`),
  open: (at: number, of: number): string => (of === 1 ? 'Open image' : `Image ${at} of ${of}, open`),
  gone: 'Image no longer available',
  ask: 'What should happen with it?',
  reading: 'Preparing attachment',
  waits: 'Sending works after the current run.',
  full: '5 of 5 attachments',
  problem: {
    limit: '5 attachments at most.',
    model: 'This model does not read images.',
    unreadable: 'Image not readable.',
    file: 'Text files and images only.',
    large: 'File too large.',
    none: 'Nothing to paste.',
    denied: 'No access to the clipboard.',
    here: 'Text only here.'
  }
}
