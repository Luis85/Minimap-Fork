import type { AbsolutePath } from '../brands'
import type { AttachId, ListedAgent } from '../claude/claude-cli'
import type { TrackedActivity } from './listed-activity'
import { sameFolder, type PathPlatform } from '../path-containment'
import type { Failure } from '../failure'

interface Launch {
  attachId: AttachId
  cwd: AbsolutePath
}

/** Eine Meldung ohne kurze ID lässt sich keinem Auftrag eindeutig zuordnen. */
export function uncertainLaunch(failure: Failure) {
  return failure.kind === 'unexpected' || failure.kind === 'unclear-start'
}

/** Mehrdeutige Kennungen erlauben auch keinen Rückschluss aus der Liste beendeter Prozesse. */
export function liveWriter(writer: Launch, live: TrackedActivity[], platform: PathPlatform) {
  const matches = live.filter((row) => row.attachId === writer.attachId)
  const row = matches[0]
  if (!row) return 'missing'
  return matches.length === 1 && row.location === 'background' && row.cwd && sameFolder(row.cwd, writer.cwd, platform)
    ? 'visible'
    : 'unclear'
}

export function confirmedEnd(writer: Launch, all: ListedAgent[], platform: PathPlatform) {
  const matches = all.filter((row) => row.attachId === writer.attachId)
  const row = matches[0]
  return (
    matches.length === 1 &&
    typeof row?.cwd === 'string' &&
    sameFolder(row.cwd, writer.cwd, platform) &&
    row.kind === 'background' &&
    (row.state === 'stopped' || row.state === 'failed' || row.state === 'done') &&
    !row.pid &&
    !row.status
  )
}
