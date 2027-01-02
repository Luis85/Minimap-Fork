import type { remoteTree as german } from '../de/remote-tree'

export const remoteTree: typeof german = {
  map: 'Mind map',
  open: (count: number): string =>
    count === 0 ? 'Mind map' : `Mind map, ${count === 1 ? '1 branch' : `${count} branches`}`,
  show: (chats) => `Mind map: ${chats} chats`,
  toChat: (title) => `Back to chat: ${title}`,
  openChat: (title) => `Open chat: ${title}`,
  toOpen: 'Open chat',
  other: 'Other chat',
  active: 'Selected, tap again to open the chat',
  choose: 'Choose a mind map',
  of: (title) => `Branch of “${title}”`,
  under: (title) => `Branches under “${title}”`,
  more: (count) => (count === 1 ? '1 more branch' : `${count} more branches`),
  fewer: 'Fewer branches',
  branches: (count: number): string => (count === 1 ? '1 branch' : `${count} branches`),
  chats: (count: number): string => (count === 1 ? '1 chat' : `${count} chats`),
  from: (title: string): string => `from “${title}”`,
  merged: (count: number): string => `From ${count} branches`,
  at: (text: string): string => `after “${text}”`,
  atEnd: 'Continue at the end',
  thought: 'Thought',
  after: (title: string): string => `After “${title}”`,
  merge: 'Merge',
  pick: 'Tap branches',
  most: (count: number): string => `At most ${count} branches`,
  task: 'What should come of it?',
  concept: (count: number): string => (count < 2 ? 'Concept' : `Concept from ${count}`),
  conceptOf: (title: string): string => `Concept: ${title}`,
  archive: (branches: number): string =>
    branches === 0 ? 'Archive' : branches === 1 ? 'Archive with 1 branch' : `Archive with ${branches} branches`
}
