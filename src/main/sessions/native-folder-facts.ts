import type { NativeFolderFacts } from '../../shared/sessions/native-folder-facts'
import type { NativeReply } from '../ports/native-agent-provider'
import type { FolderFactsReader } from '../ports/native-folder-facts'
import type { NativeConversation } from './native-conversation'

/**
 * Repository und Gedächtnis des Ordners einer Session für den Reiter „Umgebung“ (native-agent-sessions/57). Ohne
 * Leser `unsupported`; die Gründe des Lesers werden zu denen einer nativen Session: nicht lesbar und nicht geöffnet
 * `unavailable`, kein Gedächtnis `missing`.
 */
export function nativeFolderFacts(reader: FolderFactsReader | undefined) {
  async function folderFacts(item: NativeConversation): Promise<NativeReply<NativeFolderFacts>> {
    if (!reader) return { reason: 'unsupported' }
    const read = await reader.facts(item.snapshot.providerId, item.entry.cwd)
    return 'reason' in read ? { reason: 'unavailable' } : read
  }
  async function openMemory(item: NativeConversation): Promise<NativeReply<true>> {
    if (!reader) return { reason: 'unsupported' }
    const opened = await reader.openMemory(item.snapshot.providerId, item.entry.cwd)
    if (!('reason' in opened)) return opened
    return { reason: opened.reason === 'missing' ? 'missing' : 'unavailable' }
  }
  return { folderFacts, openMemory }
}
