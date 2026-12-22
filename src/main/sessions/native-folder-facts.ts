import type { NativeFolderFacts } from '../../shared/sessions/native-folder-facts'
import type { NativeReply } from '../ports/native-agent-provider'
import type { FolderFactsReader } from '../ports/native-folder-facts'
import type { NativeConversation } from './native-conversation'

/**
 * Repository und Gedächtnis des Ordners einer Session für den Reiter „Umgebung“ (native-agent-sessions/57). Ohne Leser `unsupported`; ein Fehler beim Lesen ist `unavailable`, kein Wurf.
 */
export function nativeFolderFacts(reader: FolderFactsReader | undefined) {
  async function folderFacts(item: NativeConversation): Promise<NativeReply<NativeFolderFacts>> {
    if (!reader) return { reason: 'unsupported' }
    try {
      return { value: await reader.facts(item.snapshot.providerId, item.entry.cwd) }
    } catch {
      return { reason: 'unavailable' }
    }
  }
  async function openMemory(item: NativeConversation): Promise<NativeReply<true>> {
    if (!reader) return { reason: 'unsupported' }
    const opened = await reader.openMemory(item.snapshot.providerId, item.entry.cwd).catch(() => false)
    return opened ? { value: true } : { reason: 'unavailable' }
  }
  return { folderFacts, openMemory }
}
