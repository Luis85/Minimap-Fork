import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { TrackedActivity } from '../../shared/sessions/listed-activity'
import type { AttachId, ListedAgent } from '../ports/claude-cli'
import type { Disposable } from '../ports/disposable'

interface PendingWriter {
  attachId: AttachId
  cwd: AbsolutePath
  lease: Disposable
}

export interface ManualWriter {
  reserveManual?: (cwd: AbsolutePath) => Promise<Disposable | undefined>
  holdBackground?: (pending: PendingWriter) => void
}

/** Die kurze ID ist bereits ein Startbeleg, auch wenn die Abfrage der vollen ID später scheitert. */
export function backgroundWriter(parts: ManualWriter, cwd: AbsolutePath, lease?: Disposable) {
  let accepted: AttachId | undefined
  return {
    accepted(id: AttachId) {
      accepted = id
    },
    dispose() {
      if (!lease) return
      if (accepted && parts.holdBackground) parts.holdBackground({ attachId: accepted, cwd, lease })
      else lease.dispose()
    }
  }
}

/** Nur Abfragen nach der Übernahme dürfen freigeben. Keine Freigabe durch bloßen Zeitablauf. */
export function pendingBackground() {
  const pending = new Set<PendingWriter>()
  function release(writer: PendingWriter) {
    if (pending.delete(writer)) writer.lease.dispose()
  }
  function begin() {
    const before = [...pending]
    return async (live: Map<SessionId, TrackedActivity>, stopped: () => Promise<ListedAgent[]>) => {
      if (!before.length) return
      const missing: PendingWriter[] = []
      for (const writer of before) {
        const rows = [...live.values()].filter((row) => row.attachId === writer.attachId)
        const row = rows[0]
        // Die gerade übernommene Übersicht schützt die Arbeitskopie ab jetzt regulär.
        if (rows.length === 1 && row?.location === 'background' && row.cwd === writer.cwd) release(writer)
        if (!rows.length) missing.push(writer)
      }
      if (!missing.length) return
      const all = await stopped().catch(() => [])
      for (const writer of missing) {
        if (confirmedEnd(writer, all)) release(writer)
      }
    }
  }
  return { hold: (writer: PendingWriter) => pending.add(writer), begin }
}

function confirmedEnd(writer: PendingWriter, all: ListedAgent[]) {
  const matches = all.filter((row) => row.attachId === writer.attachId)
  const row = matches[0]
  return (
    matches.length === 1 &&
    row?.cwd === writer.cwd &&
    row.kind === 'background' &&
    (row.state === 'stopped' || row.state === 'failed' || row.state === 'done') &&
    !row.pid &&
    !row.status
  )
}
