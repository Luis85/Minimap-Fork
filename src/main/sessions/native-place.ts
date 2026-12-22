import type { NativePlace } from '../../shared/sessions/native-place'
import type { NativeReply } from '../ports/native-agent-provider'
import type { PlaceReader } from '../ports/native-place'
import type { NativeConversation } from './native-conversation'

/**
 * Der Ort einer Session für den Reiter „Umgebung“ (native-agent-sessions/57): Repository und Gedächtnis ihres
 * Arbeitsordners. Ohne Leser `unsupported`; ein Fehler beim Lesen ist `unavailable`, kein Wurf.
 */
export function nativePlaces(reader: PlaceReader | undefined) {
  async function place(item: NativeConversation): Promise<NativeReply<NativePlace>> {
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
  return { place, openMemory }
}
