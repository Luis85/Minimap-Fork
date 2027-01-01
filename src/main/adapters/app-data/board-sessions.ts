/** `userData/board-sessions.json` (remote-control/265): je Umgebung die Verknüpfungen der Agenten mit Tickets und Features. */
import * as v from 'valibot'
import { sessionIdSchema, type AbsolutePath } from '../../../shared/brands'
import { folderKey, type PathPlatform } from '../../../shared/path-containment'
import { APP_FILES, type AppData } from '../../ports/app-data'
import type { BoardSession, BoardSessions } from '../../ports/board-sessions'
import { isRecord } from '../../../shared/util/as-object'
import { contentOf, writeFailure } from '../../ports/stored-content'

const list = v.fallback(v.array(v.unknown()), [])
const schema = v.object({
  kind: v.picklist(['ticket', 'feature']),
  id: v.pipe(v.string(), v.nonEmpty()),
  title: v.string(),
  session: sessionIdSchema,
  linked: v.exactOptional(v.literal(true)),
  file: v.exactOptional(v.string())
})
const same = (one: BoardSession, other: BoardSession): boolean =>
  one.kind === other.kind && one.id === other.id && one.session === other.session

/** Mit dieser Zeile dazu; dieselben Zeilen, wenn sie nichts Neues sagt. */
function added(rows: BoardSession[], one: BoardSession): BoardSession[] {
  const known = rows.find((row) => same(row, one))
  if (!known) return [...rows, one]
  const byHand = one.file !== undefined && (one.file !== known.file || one.title !== known.title)
  return known.linked && (!one.linked || byHand) ? rows.map((row) => (row === known ? one : row)) : rows
}

/** Unter Windows gilt jede Schreibweise des Ordners; geschrieben wird unter der ersten. */
export function jsonBoardSessions(data: Pick<AppData, 'read' | 'update'>, platform: PathPlatform): BoardSessions {
  const file = APP_FILES.boardSessions
  const listeners = new Set<(environment: AbsolutePath) => void>()
  const keysOf = (all: Record<string, unknown>, environment: string) =>
    Object.keys(all).filter((key) => folderKey(key, platform) === folderKey(environment, platform))
  const rowsIn = (all: Record<string, unknown>, environment: string): BoardSession[] =>
    keysOf(all, environment)
      .flatMap((key) => v.parse(list, all[key]))
      .flatMap((one) => {
        const row = v.safeParse(schema, one)
        return row.success ? [row.output] : []
      })
  function change(environment: AbsolutePath, next: (rows: BoardSession[]) => BoardSession[]): boolean {
    let changed = false
    const written = data.update(file, (stored) => {
      const current = isRecord(stored) ? stored : {}
      const before = rowsIn(current, environment)
      const after = next(before)
      changed = after !== before
      if (!changed) return undefined
      const keys = keysOf(current, environment)
      const rest = Object.fromEntries(Object.entries(current).filter(([key]) => !keys.includes(key)))
      return after.length ? { ...rest, [keys[0] ?? environment]: after } : rest
    })
    if (writeFailure(written)) return false
    if (changed) listeners.forEach((listener) => listener(environment))
    return true
  }
  return {
    of: (environment) => rowsIn(contentOf(data.read(file)) ?? {}, environment),
    link: (environment, more) => change(environment, (rows) => more.reduce(added, rows)),
    unlink: (environment, gone) =>
      change(environment, (rows) => (rows.some(gone) ? rows.filter((row) => !gone(row)) : rows)),
    onSaved(listener) {
      listeners.add(listener)
      return { dispose: () => void listeners.delete(listener) }
    }
  }
}
