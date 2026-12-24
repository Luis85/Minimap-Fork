/**
 * Wie das Backlog geordnet ist (remote-control/19): nach dem, was gerade geschieht. Hier steht die ganze Regel: Wer die
 * Liste anders ordnen will, ändert nur diese Datei.
 */
import type { RemotePull } from '../../../shared/remote/pulls'

const lanes = ['question', 'running', 'queued', 'review', 'open'] as const
export type Lane = (typeof lanes)[number]

const laneOf = ({ handover, review }: RemotePull): Lane => handover ?? (review ? 'review' : 'open')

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
