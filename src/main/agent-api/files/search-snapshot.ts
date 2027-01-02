/** Holt eine begrenzte Momentaufnahme aus demselben Suchlauf, der auch die Stücke an den Strom meldet. */
import { SEARCH_SNAPSHOT_WAIT_MS } from '../../../shared/agent-api/operations/watch-files'
import { untilAborted } from '../../../shared/util/until-aborted'
import type { Disposable } from '../../ports/disposable'
import { snapshotRows } from '../snapshot-rows'

type Chunk = { readonly done: boolean; readonly truncated: boolean }
type Search<Part> = {
  start: (emit: (chunk: Part) => void) => Disposable
  signal: AbortSignal
  ended?: AbortSignal | undefined
}

export async function searchSnapshot<Part extends Chunk, Row>(
  { start, signal, ended }: Search<Part>,
  rowsOf: (chunk: Part) => readonly Row[]
): Promise<
  | { reason: 'environment-not-open' | 'operation-failed' }
  | { latest: Part | undefined; rows: Row[]; truncated: boolean }
> {
  const deadline = AbortSignal.timeout(SEARCH_SNAPSHOT_WAIT_MS)
  const active = AbortSignal.any(ended ? [signal, ended, deadline] : [signal, deadline])
  const result = snapshotRows<Row>()
  let latest: Part | undefined
  let complete = false
  let finished = false
  let run: Disposable | undefined
  let collected: boolean
  try {
    const updates = new Promise<boolean>((resolve) => {
      if (active.aborted) return resolve(false)
      run = start((chunk) => {
        if (finished || active.aborted) return
        latest = chunk
        const fits = result.append(rowsOf(chunk))
        complete = fits && chunk.done
        if (complete || !fits) {
          finished = true
          resolve(true)
        }
      })
    })
    collected = await untilAborted(updates, active, false)
  } finally {
    finished = true
    run?.dispose()
  }
  if (ended?.aborted) return { reason: 'environment-not-open' } as const
  if (signal.aborted || (!collected && !deadline.aborted)) return { reason: 'operation-failed' } as const
  return { latest, rows: result.rows, truncated: !complete || latest?.truncated === true }
}
