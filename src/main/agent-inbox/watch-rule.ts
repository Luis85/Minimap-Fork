import { isAbsolute, relative, sep } from 'node:path'
import * as v from 'valibot'
import { profileIdSchema } from '../../shared/agent-profiles/model'
import { profileIdOf } from '../../shared/agent-profiles/read'
import type { WatchRule } from '../ports/file-watcher'

export const inboxWatchRule: WatchRule = {
  depth: 3,
  keep: [
    { depth: 0, name: '.minimap' },
    { depth: 1, name: 'chats' },
    { depth: 1, name: 'agents' },
    { depth: 3, suffix: '.md' },
    { depth: 3, name: 'tree.json' }
  ]
}

/** Ort und Baum stehen nur in der Agentenübersicht. Die Inbox kann trotz Änderung inhaltsgleich bleiben. */
export function touchesAgent(root: string, path: string): boolean {
  if (!isAbsolute(path)) return false
  const [metadata, agents, name, file, extra] = relative(root, path).split(sep)
  if (metadata !== '.minimap' || agents !== 'agents' || !name || extra !== undefined) return false
  if (!file) return !!profileIdOf(name) || v.is(profileIdSchema, name)
  return (file === 'profile.md' || file === 'tree.json') && v.is(profileIdSchema, name)
}
