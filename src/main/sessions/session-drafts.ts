/** Der Entwurf bleibt bis zum bestätigten Erstauftrag am Composer. Danach gehört er zum Chat. */
import type { NativeDraftWrite } from '../../shared/sessions/native-draft'
import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { NativeReply } from '../ports/native-agent-provider'
import type { NativeEntry, NativeHistory } from '../ports/native-history'
import type { NativeObserver } from './native-observer'
import type { SaveEntry } from './native-persistence'
import type { NativeExtras } from './native-extras'
import type { nativeRegister } from './native-registry'
export function sessionDrafts(
  store: NativeHistory,
  sessionRegister: NativeExtras['sessionRegister'],
  find: ReturnType<typeof nativeRegister>['find'],
  save: SaveEntry,
  changed: (root: AbsolutePath) => void,
  disposed: () => boolean
) {
  // Erst ein bestätigter Start löst die Kopie des Entwurfs vor der Session ab.
  function originOf(id: SessionId, phase: 'prepared' | 'sent') {
    const origin = sessionRegister?.read.get(id)?.origin
    return origin?.firstTurn === phase ? origin : undefined
  }
  const started: NativeObserver = ({ environment }, event) => {
    if (event.kind !== 'started' || !store.drafts) return
    const origin = originOf(event.sessionId, 'sent')
    if (!origin?.composer) return
    // Bei „Erneut senden“ ist der abgerissene Auftrag noch im Verlauf. Die
    // Revision, nicht die Zahl der Aufträge, schützt einen neueren Entwurf.
    const item = find(environment, event.sessionId)
    if ('reason' in item) return
    const {
      conversation: { history },
      draft
    } = item.value.entry
    if (
      history.some((turn, index) => index < history.length - 1 && turn.events.some((prior) => prior.kind === 'started'))
    )
      return
    const revision = origin.composerRevision ?? draft?.revision
    if (revision) store.drafts.clear(environment, origin.composer, revision)
  }
  function write(entry: NativeEntry, input: NativeDraftWrite): NativeReply<true> {
    const composer = originOf(input.sessionId, 'prepared')?.composer
    return composer && store.drafts
      ? store.drafts.write(entry.environment, composer, input.previous, input.draft)
      : (store.drafts?.save(entry, input.previous) ?? save(entry))
  }
  function saveDraft(root: AbsolutePath, input: NativeDraftWrite): NativeReply<true> {
    const found = find(root, input.sessionId)
    if ('reason' in found) return found
    const { entry } = found.value
    if ((entry.draft?.revision ?? null) !== input.previous) return { reason: 'busy' }
    const previous = entry.draft
    entry.draft = input.draft
    const result = write(entry, input)
    if ('reason' in result) entry.draft = previous
    else changed(root)
    return result
  }

  return {
    started,
    // Die Vorschau braucht eine Zuordnung. Der Chat entsteht auf der Platte erst mit der Nachricht.
    pending({ conversation: { snapshot, history } }: NativeEntry) {
      return !history.length && sessionRegister?.read.get(snapshot.sessionId)?.origin.firstTurn === 'prepared'
    },
    restore(root: AbsolutePath, firstTurn?: import('./native-opening').FirstTurn) {
      return typeof firstTurn === 'object' && firstTurn.restore && store.drafts
        ? store.drafts.read(root, firstTurn.composer)
        : { value: undefined }
    },
    commands: {
      belongsToComposer(id: SessionId, composer: string) {
        const row = sessionRegister?.read.get(id)
        return row?.origin.composer === composer
      },
      composerDraft(
        root: AbsolutePath,
        composer: string,
        change?: Pick<NativeDraftWrite, 'previous' | 'draft'>,
        clear?: string
      ): NativeReply<NativeDraftWrite['draft'] | null> {
        if (!store.drafts || disposed()) return { reason: 'storage' }
        if (clear) {
          const result = store.drafts.clear(root, composer, clear)
          return 'reason' in result ? result : { value: null }
        }
        if (change) {
          const saved = store.drafts.write(root, composer, change.previous, change.draft)
          return 'reason' in saved ? saved : { value: change.draft }
        }
        const result = store.drafts.read(root, composer)
        return 'reason' in result ? result : { value: result.value ?? null }
      },
      saveDraft
    }
  }
}
