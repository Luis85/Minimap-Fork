/** Sichert den Entwurf eines nativen Chats und hält abgewiesene Aufträge in seiner Warteschlange an. */
import type { AbsolutePath } from '../../shared/brands'
import type { NativeDraftWrite } from '../../shared/sessions/native-draft'
import { includeReplaced } from '../../shared/sessions/native-queue-ids'
import { pauseSavedRow } from '../../shared/sessions/native-queue-pause'
import type { NativeReply } from '../ports/native-agent-provider'
import type { SaveEntry } from './native-persistence'
import type { nativeRegister } from './native-registry'
import type { NativeEntry } from './native-store'
import type { startNative } from './start-native'

/** Eine fehlgeschlagene Änderung des Fensters wird zurückgenommen. Die Pause aus dem Hauptprozess bleibt bestehen. */
export function nativeDraftWrites(
  find: ReturnType<typeof nativeRegister>['find'],
  save: SaveEntry,
  changed: (root: AbsolutePath) => void
) {
  function saveDraft(root: AbsolutePath, input: NativeDraftWrite): NativeReply<true> {
    const found = find(root, input.sessionId)
    if ('reason' in found) return found
    const { entry } = found.value
    if ((entry.draft?.revision ?? null) !== input.previous) return { reason: 'busy' }
    const previous = entry.draft
    entry.draft = input.draft
    const result = save(entry)
    if ('reason' in result) entry.draft = previous
    else if (previous?.items.length || previous?.plan || previous?.review) changed(root)
    return result
  }

  /** Eine abgewiesene Zeile darf auch nach dem Schließen des Fensters nicht von
   * selbst starten. Bei einem Schreibfehler bleibt die Pause für die nächste
   * Sicherung vorgemerkt. Nur eine erfolgreiche Sicherung erhält einen Beleg. */
  function pauseDraft(entry: NativeEntry, input: Parameters<typeof startNative>[1]) {
    const found = find(entry.environment, input.sessionId)
    if ('reason' in found || found.value.entry !== entry) return
    const change = pauseSavedRow(entry.draft, input)
    if (!change) return
    const sent = new Map(entry.conversation.history.map(({ commandId, prompt }) => [commandId, prompt]))
    if (includeReplaced(sent).has(input.commandId)) return
    entry.draft = change.draft
    const result = save(entry, { event: true })
    changed(entry.environment)
    if ('value' in result) return change.pause
  }

  return { saveDraft, pauseDraft }
}
