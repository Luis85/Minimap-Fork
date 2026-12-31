import * as v from 'valibot'
import { absolutePathSchema, type AbsolutePath } from '../../shared/brands'
import { routineRow, type RoutineRow } from '../../shared/remote/routines'
import type { ProfileDocument } from '../ports/profile-document'

const item = v.object({ ...routineRow.entries, root: absolutePathSchema, day: v.optional(v.string()) })
export type StoredRoutine = v.InferOutput<typeof item>
const document = v.object({ rows: v.array(item) })
export function routineStore(file: ProfileDocument, changed: () => void) {
  function read() {
    const content = file.read()
    if (!content.ok) return
    const parsed = v.safeParse(document, content.value ?? { rows: [] })
    if (parsed.success) return parsed.output.rows
  }
  function write(rows: StoredRoutine[]) {
    const saved = file.update(() => ({ rows })).ok
    if (saved) changed()
    return saved
  }
  function list(rows: StoredRoutine[], root: AbsolutePath): { rows: RoutineRow[] } {
    return {
      rows: rows
        .filter((row) => row.root === root)
        .map(({ id, revision, config, runs }) => ({ id, revision, config, runs }))
    }
  }
  function recover() {
    const rows = read()
    if (!rows) return
    let changed = false
    for (const row of rows) {
      const run = row.runs[0]
      if (run?.status !== 'running') continue
      run.status = 'interrupted'
      run.ended = Date.now()
      changed = true
    }
    if (changed) write(rows)
  }
  return { read, write, list, recover }
}
