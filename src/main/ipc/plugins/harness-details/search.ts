import type { NativeEntry } from '../../../ports/native-history'
import type { AbsolutePath } from '../../../../shared/brands'
import { maskText } from '../../../../shared/util/mask-secrets'
import { responseText } from '../../../../shared/harness/turns'
import { searchSize, type TurnHit, type TurnQuery } from '../../../../shared/harness/search'
import { fileEvidence } from '../../../sessions'
import { type Indexed } from './turns'
import { normalizePath, type LogPolicy, excluded } from '../../../../shared/sessions/log-policy'

type FileMark = { path: string; previous?: string; sequence: number; patch?: string }
function marks(row: Indexed, policy: LogPolicy) {
  const { session, entry } = row
  const saved = session.verifiedDiffs?.find((item) => item.commandId === entry.commandId)
  const files = new Map<string, FileMark>()
  for (const e of entry.events) {
    if (e.kind !== 'tool' || e.tool.status !== 'completed' || e.tool.provenance === 'proposal') continue
    const evidence = fileEvidence(session.cwd, e)
    if (!evidence) continue
    const path = maskText(evidence.entry)
    const previous =
      e.tool.change === 'renamed' && e.tool.previous
        ? fileEvidence(session.cwd, { ...e, tool: { ...e.tool, target: e.tool.previous } })?.entry
        : undefined
    if (excluded(policy, evidence.entry, previous) || session.omittedDiffs?.includes(e.sequence)) continue
    const verified = saved?.files.find((file) => file.path === path && file.sequence === e.sequence)
    files.set(path, {
      path,
      sequence: e.sequence,
      ...(previous && { previous: maskText(previous) }),
      ...(verified && { patch: verified.patch })
    })
  }
  return [...files.values()]
}
function eligible(row: Indexed, q: TurnQuery) {
  const at = row.entry.submittedAt
  if (q.session && q.session !== row.session.conversation.snapshot.sessionId) return false
  if (q.from != null && (at == null || at < q.from)) return false
  return q.until == null || (at != null && at < q.until)
}
function matchText(value: string, term: string) {
  return value.toLowerCase().includes(term)
}
function messages(row: Indexed, q: TurnQuery, base: Omit<TurnHit, 'section'>, results: TurnHit[]) {
  const { entry } = row
  if (q.source === 'diff') return
  if (
    q.source !== 'output' &&
    matchText(maskText((entry.promptPrefix ?? '') + '\n' + entry.prompt.slice(0, 100000)), q.text)
  )
    results.push({ ...base, section: 'input' })
  if (q.source === 'input') return
  const text = maskText(responseText(entry.events)).slice(0, 100000)
  if (text && matchText(text, q.text)) results.push({ ...base, section: 'output' })
}
function record(row: Indexed, q: TurnQuery, files: FileMark[], results: TurnHit[]) {
  if (!eligible(row, q) || (q.path && !files.length)) return
  const session = row.session.conversation.snapshot.sessionId
  const runId = row.entry.events.find((e) => e.kind === 'started')?.runId
  const base = {
    key: JSON.stringify([session, row.entry.commandId]),
    session,
    at: row.entry.submittedAt ?? null,
    ordinal: row.ordinal,
    runId,
    verified: false
  }
  if (q.text || q.source !== 'all' || !q.path) messages(row, q, base, results)
  if (q.source !== 'all' && q.source !== 'diff') return
  for (const file of files) {
    if (q.text && (!file.patch || !matchText(file.patch, q.text))) continue
    results.push({
      ...base,
      section: 'diff',
      path: file.path,
      previous: file.previous,
      sequence: file.sequence,
      verified: file.patch != null
    })
  }
}
function newest(a: Indexed, b: Indexed) {
  return (b.entry.submittedAt ?? 0) - (a.entry.submittedAt ?? 0) || b.ordinal - a.ordinal
}
/** Nur explizite Umbenennungen verbinden frühere Pfade. Kein Rückschluss aus gleichen Dateinamen. */
function lineage(files: FileMark[], paths: Set<string>, windows: boolean) {
  const selected = files.filter((file) => paths.has(normalizePath(file.path, windows)))
  for (const file of selected) {
    if (!file.previous) continue
    paths.delete(normalizePath(file.path, windows))
    paths.add(normalizePath(file.previous, windows))
  }
  return selected
}
export async function searchTurns(root: AbsolutePath, sessions: NativeEntry[], input: TurnQuery, policy: LogPolicy) {
  const windows = !root.startsWith('/')
  const q = { ...input, path: normalizePath(input.path.trim(), windows), text: input.text.trim().toLowerCase() }
  const rows: Indexed[] = []
  for (const session of sessions) {
    if (session.environment !== root) continue
    session.conversation.history.forEach((entry, index) => rows.push({ session, entry, ordinal: index + 1 }))
  }
  const results: TurnHit[] = []
  let paths = new Set([q.path])
  const legacy = new Map<NativeEntry, Set<string>>()
  let count = 0
  for (const row of rows.sort(newest)) {
    if (++count % 128 === 0) await new Promise<void>((resolve) => setImmediate(resolve))
    const files = marks(row, policy)
    if (row.entry.submittedAt == null) {
      if (!legacy.has(row.session)) legacy.set(row.session, new Set([q.path]))
      paths = legacy.get(row.session)!
    }
    record(row, q, q.path ? lineage(files, paths, windows) : files, results)
  }
  return { hits: results.slice(q.offset, q.offset + searchSize), total: results.length }
}
