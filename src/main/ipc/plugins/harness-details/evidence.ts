import type { NativeSessions } from '../../../sessions'
import type { NativeEntry } from '../../../ports/native-history'
import type { AbsolutePath } from '../../../../shared/brands'
import type { Turn } from '../../../../shared/harness/turns'
import { maskText } from '../../../../shared/util/mask-secrets'
import type { ChangeFile } from '../../../../shared/sessions/native-changes'

function projection(files: ChangeFile[]) {
  let remaining = 64000
  return files.map((file) => {
    const patch = file.hunks
      .map((h) =>
        ['@@ ' + h.start + ' @@', ...h.removed.map((line) => '- ' + line), ...h.added.map((line) => '+ ' + line)].join(
          '\n'
        )
      )
      .join('\n')
    const text = maskText(patch).slice(0, remaining)
    remaining -= text.length
    return {
      path: maskText(file.entry),
      verified: file.origin === 'agent',
      sequence: file.sequence,
      patch: text,
      clipped: text.length < patch.length && remaining === 0,
      added: file.hunks.reduce((n, h) => n + h.added.length, 0),
      removed: file.hunks.reduce((n, h) => n + h.removed.length, 0)
    }
  })
}
export async function attachEvidence(
  sessions: Pick<NativeSessions, 'find'>,
  root: AbsolutePath,
  entries: NativeEntry[],
  detail: Turn
) {
  const session = entries.find((item) => item.conversation.snapshot.sessionId === detail.session)
  if (!session) return
  const turn = session.conversation.history[detail.ordinal - 1]
  if (!turn || !detail.tools) return
  const current = sessions.find(root, session.conversation.snapshot.sessionId)
  if ('reason' in current) return
  const evidence = await current.value.evidence(turn.commandId, detail.revision)
  if (!evidence) return
  detail.changes = projection(evidence.files)
  detail.incomplete = evidence.partial
}
