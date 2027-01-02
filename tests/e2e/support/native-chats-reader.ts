/**
 * Liest die Chats aus dem Profil der Testapp mit dem Code der App (remote-control/375), auch während sie läuft. Er schreibt
 * nichts: Aufräumen und Abschriften sind Sache der App.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { readChats } from '../../../src/main/adapters/app-data/chat-reading'
import { readStand } from '../../../src/main/adapters/app-data/chat-stand'
import type { ChatFiles } from '../../../src/main/ports/chat-files'
import type { NativeEntry } from '../../../src/main/ports/native-history'

export function chatsIn(folder: string): NativeEntry[] {
  const nothing = () => ({ value: true }) as const
  const files: ChatFiles = {
    names: () => ({ value: readdirSync(folder) }),
    read: (name) => ({ value: existsSync(join(folder, name)) ? readFileSync(join(folder, name), 'utf8') : undefined }),
    write: nothing,
    append: nothing,
    remove: nothing,
    setAside: nothing,
    writeLater: async () => nothing(),
    old: { stamp: () => ({ value: '' }), drop: async () => ({ value: '' }) }
  }
  const stand = readStand(files)
  const removed = 'value' in stand && stand.value ? [...stand.value.gone, ...stand.value.leaving] : []
  const read = readChats(files, removed)
  if ('reason' in read) throw new Error(read.reason)
  return Array.from(read.value.chats.values(), ({ entry }) => entry)
}
