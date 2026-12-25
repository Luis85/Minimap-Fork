/**
 * Wie das Backlog geordnet ist (remote-control/19): nach dem, was gerade geschieht. Hier steht die ganze Regel: Wer die
 * Liste anders ordnen will, ändert nur diese Datei.
 */
import { pullNeedsYou, type RemoteBranch, type RemotePull, type RemotePullList } from '../../../shared/remote/pulls'

const lanes = ['question', 'running', 'queued', 'review', 'open'] as const
export type Lane = (typeof lanes)[number]

const laneOf = (pull: RemotePull): Lane =>
  pullNeedsYou(pull) ? 'question' : (pull.handover ?? (pull.review ? 'review' : 'open'))

/**
 * Die Gruppen, in denen etwas steht; darin die jüngste Änderung zuerst, und wovon keine bekannt ist, am Ende.
 * `project` leer: alle.
 */
export function pullGroups(rows: readonly RemotePull[], project: string): { lane: Lane; rows: RemotePull[] }[] {
  const age = ({ quietMs }: RemotePull): number => quietMs ?? Number.MAX_VALUE
  const shown = rows.filter((pull) => !project || pull.project === project).sort((a, b) => age(a) - age(b))
  return lanes
    .map((lane) => ({ lane, rows: shown.filter((pull) => laneOf(pull) === lane) }))
    .filter((group) => group.rows.length)
}

/** Wie alt der Abgleich ist. Git ist die Grundlage: Das Alter von GitHub zählt nur, solange noch nichts geholt ist. */
export const syncAge = ({ fetchedMs, fetchFailed, syncedMs }: RemotePullList['projects'][number]): number | undefined =>
  fetchedMs ?? (fetchFailed ? undefined : syncedMs)

/** Die Branches ohne Pull Request dieses Projekts, der jüngste Commit zuerst. */
export function looseBranches(branches: readonly RemoteBranch[], project: string): RemoteBranch[] {
  return branches
    .filter((branch) => !project || branch.project === project)
    .toSorted((a, b) => (a.quietMs ?? 0) - (b.quietMs ?? 0))
}
