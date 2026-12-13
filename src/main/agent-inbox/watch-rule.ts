import type { WatchRule } from '../ports/file-watcher'

export const inboxWatchRule: WatchRule = {
  depth: 3,
  keep: [
    { depth: 0, name: '.minimap' },
    { depth: 1, name: 'chats' },
    { depth: 1, name: 'agents' },
    { depth: 3, suffix: '.md' }
  ]
}
