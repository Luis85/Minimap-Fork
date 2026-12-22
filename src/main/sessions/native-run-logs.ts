import type { AbsolutePath, SessionId } from '../../shared/brands'
import { diffLimit, previewDiff, type SavedDiff } from '../../shared/sessions/native-diff'
import type { ChangeFile } from '../../shared/sessions/native-changes'
import type { NativeEntry } from './native-store'
import type { NativeObserver } from './native-observer'
import type { NativeConversation } from './native-conversation'
import type { NativeReply } from '../ports/native-agent-provider'

type Lookup = (root: AbsolutePath, id: SessionId) => NativeReply<Pick<NativeConversation, 'entry' | 'evidence'>>
function retain(entry: NativeEntry, commandId: string, item: ChangeFile) {
  if (item.origin !== 'agent' || item.sequence === null) return false
  const log = (entry.verifiedDiffs ??= [])
  let turn = log.find((row) => row.commandId === commandId)
  if (!turn) {
    turn = { commandId, files: [] }
    log.push(turn)
  }
  const view = previewDiff(item, diffLimit)
  const previous = turn.files.find((file) => file.path === view.path)
  if (previous && previous.sequence >= item.sequence) return false
  const next = turn.files.filter((file) => file !== previous)
  const change: SavedDiff['files'][number] = { ...view, verified: true, sequence: item.sequence }
  next.push(change)
  turn.files = bounded(next)
  return true
}

function bounded(files: SavedDiff['files']) {
  let remaining = diffLimit
  return files
    .sort((a, b) => a.sequence - b.sequence)
    .slice(-64)
    .map((file) => {
      const patch = file.patch.slice(0, remaining)
      remaining -= patch.length
      return { ...file, patch, clipped: file.clipped || patch.length < file.patch.length }
    })
}

/** Das Journal gehört der Session. Späte Prüfungen dürfen gelöschte oder ersetzte Sessions nie zurückbringen. */
export function createRunLogs(find: Lookup, save: (later: boolean, entry: NativeEntry) => unknown) {
  let policy: (() => boolean) | undefined
  const pending = new Set<Promise<void>>()
  function retainRunLogs(enabled: () => boolean) {
    policy = enabled
    return {
      dispose() {
        if (policy === enabled) policy = undefined
      }
    }
  }
  const enabled = () => policy?.() ?? false
  async function capture(root: AbsolutePath, id: SessionId, sequence: number) {
    const found = find(root, id)
    if ('reason' in found) return
    const { entry, evidence } = found.value
    const command = entry.conversation.history.at(-1)?.commandId
    if (!command) return
    const data = await evidence(command, sequence, 'latest-file')
    const file = data?.files.find((item) => item.sequence === sequence)
    if (!file || !enabled()) return
    const live = find(root, id)
    if ('value' in live && live.value.entry === entry && retain(entry, command, file)) save(false, entry)
  }
  const observe: NativeObserver = ({ environment }, event) => {
    if (event.kind !== 'tool' || event.tool.action !== 'file' || event.tool.status !== 'completed') return
    if (event.tool.provenance === 'proposal' || !enabled()) return
    const task = capture(environment, event.sessionId, event.sequence)
    pending.add(task)
    const release = () => pending.delete(task)
    void task.then(release, release)
  }
  function flush() {
    if (pending.size) return Promise.allSettled(pending).then(() => undefined)
  }
  return { observe, enabled, retainRunLogs, flush }
}
