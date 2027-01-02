/** Nur nach Zustimmung je Umgebung. Vor und nach einem asynchronen Lesen gilt die aktuelle Freigabe. */
import { randomUUID } from 'node:crypto'
import type { AbsolutePath } from '../../shared/brands'
import { TOOL_DETAIL_RETENTION_MS, type RawToolDetail, type ToolDetails } from '../../shared/costs/tool-details'
import type { CostProfile, ToolRecording } from '../ports/cost-profile'
import { mergePreviews } from './tool-preview'

interface Parts {
  profile: Pick<CostProfile, 'recordings' | 'saveRecordings'>
  transcripts(root: AbsolutePath, since: number): Promise<RawToolDetail[]>
  native(root: AbsolutePath, since: number): RawToolDetail[]
  roots(): AbsolutePath[]
  onError(): void
}

const state = (recording?: ToolRecording): ToolDetails => ({
  enabled: !!recording,
  ...(recording && { since: recording.since, shared: recording.shared === true }),
  calls: recording?.calls ?? []
})

export function createToolRecording({ profile, transcripts, native, roots, onError }: Parts) {
  let disposed = false
  const pending = new Map<AbsolutePath, Promise<ToolDetails>>()
  function current() {
    const recordings = profile.recordings()
    let changed = false
    const now = Date.now()
    for (const entry of Object.values(recordings)) {
      const retained = entry.calls.filter(
        (call) => call.at >= entry.since && call.at > now - TOOL_DETAIL_RETENTION_MS && call.at <= now
      )
      if (retained.length !== entry.calls.length) {
        changed = true
        entry.calls = retained
      }
    }
    if (changed) profile.saveRecordings(recordings)
    return recordings
  }

  function share(root: AbsolutePath, shared: boolean) {
    const records = current()
    const entry = records[root]
    if (!entry) return state()
    if (entry.shared !== shared) entry.generation = randomUUID()
    entry.shared = shared
    profile.saveRecordings(records)
    return state(entry)
  }

  function set(root: AbsolutePath, enabled: boolean) {
    const records = current()
    if (enabled === !!records[root]) return state(records[root])
    if (enabled) records[root] = { generation: randomUUID(), since: Date.now(), calls: [] }
    else delete records[root]
    profile.saveRecordings(records)
    pending.delete(root)
    return state(records[root])
  }

  async function collect(root: AbsolutePath, start: ToolRecording) {
    const since = Math.max(start.since, Date.now() - TOOL_DETAIL_RETENTION_MS + 1)
    const calls = await transcripts(root, since)
    if (disposed) return state()
    const records = current()
    const entry = records[root]
    if (entry?.generation !== start.generation) return state()
    const now = Date.now()
    const next = mergePreviews(
      entry.calls,
      calls,
      native(root, since),
      Math.max(since, now - TOOL_DETAIL_RETENTION_MS + 1),
      now
    )
    if (JSON.stringify(next) !== JSON.stringify(entry.calls)) {
      entry.calls = next
      profile.saveRecordings(records)
    }
    return state(entry)
  }

  function refresh(root: AbsolutePath, start: ToolRecording) {
    const active = pending.get(root)
    if (active) return active
    const read = collect(root, start).finally(() => {
      if (pending.get(root) === read) pending.delete(root)
    })
    pending.set(root, read)
    return read
  }

  function sweep() {
    try {
      const entries = current()
      if (!Object.keys(entries).length) return
      for (const root of new Set(roots())) {
        const entry = entries[root]
        if (entry) void refresh(root, entry).catch(onError)
      }
    } catch {
      onError()
    }
  }
  sweep()
  const timer = setInterval(sweep, 60_000)
  timer.unref()
  return {
    set,
    share,
    async read(root: AbsolutePath) {
      const start = current()[root]
      return start ? refresh(root, start) : state()
    },
    dispose() {
      disposed = true
      clearInterval(timer)
    }
  }
}

/** Anbieter liefern manche Inhalte nur bei der Ausführung, außerhalb von Journal und Transkript. */
export function recordLiveTool(profile: Parts['profile'], root: AbsolutePath, call: RawToolDetail) {
  const entries = profile.recordings()
  const entry = entries[root]
  if (!entry) return
  const now = Date.now()
  const since = Math.max(entry.since, now - TOOL_DETAIL_RETENTION_MS + 1)
  if (call.at < since || call.at > now) return
  entry.calls = mergePreviews(
    entry.calls.filter((row) => row.at >= since),
    [],
    [call],
    since,
    now
  )
  profile.saveRecordings(entries)
}
